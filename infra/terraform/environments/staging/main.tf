locals {
  name = "${var.project_name}-${var.environment}"
  tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

module "network" {
  source = "../../modules/network"

  name               = local.name
  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  smtp_egress_cidr   = var.smtp_egress_cidr
  smtp_port          = var.smtp_port
  tags               = local.tags
}

module "observability" {
  source = "../../modules/observability"

  name                = local.name
  aws_region          = var.aws_region
  vpc_id              = module.network.vpc_id
  ecs_cluster_name    = local.name
  web_service_name    = "${local.name}-web"
  api_service_name    = "${local.name}-api"
  database_identifier = "${local.name}-postgres"
  cache_identifier    = "${local.name}-redis"
  budget_limit_usd    = var.budget_limit_usd
  budget_alert_email  = var.budget_alert_email
  tags                = local.tags
}

module "storage_edge" {
  source = "../../modules/storage-edge"

  name                 = local.name
  aws_region           = var.aws_region
  media_bucket_name    = var.media_bucket_name
  alb_logs_bucket_name = var.alb_logs_bucket_name
  tags                 = local.tags
}

module "data" {
  source = "../../modules/data"

  name                       = local.name
  isolated_subnet_ids        = module.network.isolated_subnet_ids
  postgres_security_group_id = module.network.security_group_ids.postgres
  redis_security_group_id    = module.network.security_group_ids.redis
  redis_log_group_name       = module.observability.redis_log_group_name
  tags                       = local.tags

  depends_on = [module.observability]
}

module "containers" {
  source = "../../modules/containers"

  name              = local.name
  aws_region        = var.aws_region
  vpc_id            = module.network.vpc_id
  public_subnet_ids = module.network.public_subnet_ids
  security_group_ids = {
    alb = module.network.security_group_ids.alb
    web = module.network.security_group_ids.web
    api = module.network.security_group_ids.api
  }
  alb_certificate_arn     = var.alb_certificate_arn
  app_hostname            = var.app_hostname
  image_digests           = var.image_digests
  smtp_port               = var.smtp_port
  alb_logs_bucket_name    = module.storage_edge.alb_logs_bucket_name
  web_log_group_name      = module.observability.ecs_web_log_group_name
  api_log_group_name      = module.observability.ecs_api_log_group_name
  database_endpoint       = module.data.database_endpoint
  database_port           = module.data.database_port
  api_runtime_secret_arn  = module.data.api_runtime_secret_arn
  api_runtime_kms_key_arn = module.data.api_runtime_kms_key_arn
  cache_endpoint          = module.data.cache_endpoint
  cache_port              = module.data.cache_port
  media_bucket_name       = module.storage_edge.media_bucket_name
  media_bucket_arn        = module.storage_edge.media_bucket_arn
  media_kms_key_arn       = module.storage_edge.media_kms_key_arn
  tags                    = local.tags
}
