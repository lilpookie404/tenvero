mock_provider "aws" {}

override_resource {
  target          = module.network.aws_security_group.alb
  override_during = plan

  values = {
    id = "sg-alb"
  }
}

override_resource {
  target          = module.network.aws_security_group.api
  override_during = plan

  values = {
    id = "sg-api"
  }
}

override_resource {
  target          = module.containers.aws_ecr_repository.this["api"]
  override_during = plan

  values = {
    repository_url = "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-api"
  }
}

override_resource {
  target          = module.containers.aws_ecr_repository.this["clamav"]
  override_during = plan

  values = {
    repository_url = "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-clamav"
  }
}

override_resource {
  target          = module.containers.aws_ecr_repository.this["web"]
  override_during = plan

  values = {
    repository_url = "123456789012.dkr.ecr.ap-south-1.amazonaws.com/tenvero-staging-web"
  }
}

variables {
  alb_certificate_arn = "arn:aws:acm:ap-south-1:123456789012:certificate/00000000-0000-0000-0000-000000000000"
  app_hostname        = "staging.tenvero.example"
  budget_alert_email  = "platform@example.com"
  budget_limit_usd    = 50
  image_digests = {
    api    = "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    clamav = "sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    web    = "sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
  }
  smtp_egress_cidr = "203.0.113.10/32"
  smtp_port        = 587
}

run "staging_is_secure_by_default" {
  command = plan

  assert {
    condition     = output.aws_region == "ap-south-1"
    error_message = "Staging must be modeled in ap-south-1."
  }

  assert {
    condition     = module.data.security.database_storage_encrypted && !module.data.security.database_public && !module.data.security.database_multi_az
    error_message = "PostgreSQL must be encrypted, private, and single-AZ."
  }

  assert {
    condition     = module.data.security.cache_at_rest_encrypted && module.data.security.cache_in_transit_encrypted && module.data.security.cache_node_count == 1
    error_message = "Redis must use encryption at rest and in transit with exactly one node."
  }

  assert {
    condition     = module.storage_edge.security.media_versioning_enabled
    error_message = "The media bucket must be versioned."
  }

  assert {
    condition     = module.storage_edge.security.media_encryption == "aws:kms"
    error_message = "The media bucket must enable server-side encryption."
  }

  assert {
    condition     = module.storage_edge.security.media_public_blocked
    error_message = "The media bucket must block every form of public access."
  }

  assert {
    condition     = module.storage_edge.security.viewer_protocol_policy == "redirect-to-https"
    error_message = "CloudFront must redirect viewers to HTTPS."
  }

  assert {
    condition     = module.containers.staging_contract.redirect_protocol == "HTTPS" && module.containers.staging_contract.redirect_port == "443"
    error_message = "The ALB HTTP listener must redirect to HTTPS on port 443."
  }

  assert {
    condition     = module.containers.staging_contract.application_origin == "https://staging.tenvero.example"
    error_message = "Application origins must use the hostname covered by the ALB certificate."
  }

  assert {
    condition = module.containers.staging_contract.image_references == {
      api    = "${output.ecr_repositories.api}@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
      clamav = "${output.ecr_repositories.clamav}@sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
      web    = "${output.ecr_repositories.web}@sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
    }
    error_message = "ECS task definitions must use immutable ECR image digests."
  }
}

run "network_access_is_least_privilege" {
  command = plan

  assert {
    condition     = module.network.ingress_contract.web_source == module.network.security_group_ids.alb
    error_message = "The web task must accept inbound traffic only from the ALB security group."
  }

  assert {
    condition     = module.network.ingress_contract.api_source == module.network.security_group_ids.alb
    error_message = "The API task must accept inbound traffic only from the ALB security group."
  }

  assert {
    condition     = module.network.ingress_contract.postgres_source == module.network.security_group_ids.api
    error_message = "PostgreSQL must accept inbound traffic only from the API ECS security group."
  }

  assert {
    condition     = module.network.ingress_contract.redis_source == module.network.security_group_ids.api
    error_message = "Redis must accept inbound traffic only from the API ECS security group."
  }
  assert {
    condition     = module.network.smtp_egress_contract.cidr_ipv4 == "203.0.113.10/32" && module.network.smtp_egress_contract.port == 587 && module.network.smtp_egress_contract.protocol == "tcp" && module.containers.staging_contract.smtp_port == 587
    error_message = "API SMTP egress must be constrained to the approved CIDR and port."
  }
}

run "staging_uses_single_tasks_and_a_required_budget" {
  command = plan

  assert {
    condition     = module.containers.staging_contract.web_desired_count == 1 && module.containers.staging_contract.api_desired_count == 1
    error_message = "Staging must run exactly one web task and one API task."
  }

  assert {
    condition     = module.observability.monthly_budget_limit == "50"
    error_message = "The required monthly budget must be applied to AWS Budgets."
  }

  assert {
    condition     = length(output.ecr_repositories) == 3
    error_message = "Staging must expose web, API, and ClamAV ECR repositories."
  }
}

run "rejects_a_non_positive_budget" {
  command = plan

  variables {
    budget_limit_usd = 0
  }

  expect_failures = [var.budget_limit_usd]
}
