mock_provider "aws" {}

variables {
  name                = "tenvero-staging"
  aws_region          = "ap-south-1"
  vpc_id              = "vpc-test"
  public_subnet_ids   = ["subnet-a", "subnet-b"]
  security_group_ids  = { alb = "sg-alb", web = "sg-web", api = "sg-api" }
  alb_certificate_arn = "arn:aws:acm:ap-south-1:123456789012:certificate/00000000-0000-0000-0000-000000000000"
  app_hostname        = "staging.tenvero.example"
  image_digests = {
    api    = "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    clamav = "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    web    = "sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
  }
  alb_logs_bucket_name    = "tenvero-staging-alb-logs"
  web_log_group_name      = "/tenvero/staging/web"
  api_log_group_name      = "/tenvero/staging/api"
  database_endpoint       = "postgres.internal"
  database_port           = 5432
  api_runtime_secret_arn  = "arn:aws:secretsmanager:ap-south-1:123456789012:secret:api-runtime"
  api_runtime_kms_key_arn = "arn:aws:kms:ap-south-1:123456789012:key/00000000-0000-0000-0000-000000000000"
  smtp_port               = 587
  cache_endpoint          = "redis.internal"
  cache_port              = 6379
  media_bucket_name       = "tenvero-staging-media"
  media_bucket_arn        = "arn:aws:s3:::tenvero-staging-media"
  media_kms_key_arn       = "arn:aws:kms:ap-south-1:123456789012:key/11111111-1111-1111-1111-111111111111"
}

run "task_definitions_use_immutable_image_digests" {
  command = plan

  module {
    source = "../../modules/containers"
  }

  override_resource {
    target          = aws_ecr_repository.this["api"]
    override_during = plan
    values          = { repository_url = "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-api" }
  }

  override_resource {
    target          = aws_ecr_repository.this["clamav"]
    override_during = plan
    values          = { repository_url = "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-clamav" }
  }

  override_resource {
    target          = aws_ecr_repository.this["web"]
    override_during = plan
    values          = { repository_url = "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-web" }
  }

  assert {
    condition     = jsondecode(aws_ecs_task_definition.web.container_definitions)[0].image == "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-web@sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
    error_message = "The web task definition must use its immutable ECR digest."
  }

  assert {
    condition     = one([for container in jsondecode(aws_ecs_task_definition.api.container_definitions) : container.image if container.name == "api"]) == "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-api@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    error_message = "The API container must use its immutable ECR digest."
  }

  assert {
    condition     = one([for container in jsondecode(aws_ecs_task_definition.api.container_definitions) : container.image if container.name == "clamav"]) == "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-clamav@sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    error_message = "The ClamAV sidecar must use its immutable ECR digest."
  }
}

run "rejects_a_mutable_environment_tag" {
  command = plan

  module {
    source = "../../modules/containers"
  }

  variables {
    image_digests = {
      api    = "staging"
      clamav = "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
      web    = "sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
    }
  }

  expect_failures = [var.image_digests]
}
