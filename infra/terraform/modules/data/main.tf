resource "aws_db_subnet_group" "this" {
  name       = "${var.name}-postgres"
  subnet_ids = var.isolated_subnet_ids

  tags = merge(var.tags, { Name = "${var.name}-postgres" })
}

resource "aws_kms_key" "secrets" {
  description             = "${var.name} application and database secrets"
  enable_key_rotation     = true
  deletion_window_in_days = 30

  tags = merge(var.tags, { Name = "${var.name}-secrets" })
}

resource "aws_kms_alias" "secrets" {
  name          = "alias/${var.name}-secrets"
  target_key_id = aws_kms_key.secrets.key_id
}

resource "aws_secretsmanager_secret" "api_runtime" {
  name                    = "${var.name}/api-runtime"
  description             = "Future API runtime values; no secret version is managed in Terraform."
  kms_key_id              = aws_kms_key.secrets.arn
  recovery_window_in_days = 30

  tags = merge(var.tags, { Name = "${var.name}-api-runtime" })
}

resource "aws_db_instance" "postgres" {
  identifier = "${var.name}-postgres"

  engine         = "postgres"
  engine_version = "17.6"
  instance_class = var.database_instance_class

  db_name                       = "tenvero"
  username                      = "tenvero_admin"
  manage_master_user_password   = true
  master_user_secret_kms_key_id = aws_kms_key.secrets.arn
  port                          = 5432

  allocated_storage     = 20
  max_allocated_storage = 100
  storage_type          = "gp3"
  storage_encrypted     = true

  db_subnet_group_name   = aws_db_subnet_group.this.name
  vpc_security_group_ids = [var.postgres_security_group_id]
  publicly_accessible    = false
  multi_az               = false

  backup_retention_period         = 7
  backup_window                   = "19:00-20:00"
  maintenance_window              = "sun:20:30-sun:21:30"
  auto_minor_version_upgrade      = true
  deletion_protection             = true
  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]
  performance_insights_enabled    = true
  skip_final_snapshot             = false
  final_snapshot_identifier       = "${var.name}-postgres-final"
  copy_tags_to_snapshot           = true

  iam_database_authentication_enabled = true

  tags = merge(var.tags, { Name = "${var.name}-postgres" })
}

resource "aws_elasticache_subnet_group" "this" {
  name       = "${var.name}-redis"
  subnet_ids = var.isolated_subnet_ids
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id = "${var.name}-redis"
  description          = "${var.name} single-node encrypted Redis"

  engine               = "redis"
  engine_version       = "7.1"
  node_type            = var.redis_node_type
  port                 = 6379
  num_cache_clusters   = 1
  parameter_group_name = "default.redis7"

  automatic_failover_enabled = false
  multi_az_enabled           = false
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  transit_encryption_mode    = "required"

  subnet_group_name  = aws_elasticache_subnet_group.this.name
  security_group_ids = [var.redis_security_group_id]

  snapshot_retention_limit   = 1
  snapshot_window            = "18:00-19:00"
  maintenance_window         = "sun:21:30-sun:22:30"
  auto_minor_version_upgrade = true
  apply_immediately          = false

  log_delivery_configuration {
    destination      = var.redis_log_group_name
    destination_type = "cloudwatch-logs"
    log_format       = "json"
    log_type         = "engine-log"
  }

  log_delivery_configuration {
    destination      = var.redis_log_group_name
    destination_type = "cloudwatch-logs"
    log_format       = "json"
    log_type         = "slow-log"
  }

  tags = merge(var.tags, { Name = "${var.name}-redis" })
}
