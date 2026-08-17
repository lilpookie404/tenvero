mock_provider "aws" {}

run "network_ingress_is_exact_and_complete" {
  command = plan

  module {
    source = "../../modules/network"
  }

  variables {
    name               = "tenvero-staging"
    availability_zones = ["ap-south-1a", "ap-south-1b"]
    smtp_egress_cidr   = "203.0.113.10/32"
    smtp_port          = 587
  }

  override_resource {
    target          = aws_security_group.alb
    override_during = plan
    values          = { id = "sg-alb" }
  }

  override_resource {
    target          = aws_security_group.web
    override_during = plan
    values          = { id = "sg-web" }
  }

  override_resource {
    target          = aws_security_group.api
    override_during = plan
    values          = { id = "sg-api" }
  }

  override_resource {
    target          = aws_security_group.postgres
    override_during = plan
    values          = { id = "sg-postgres" }
  }

  override_resource {
    target          = aws_security_group.redis
    override_during = plan
    values          = { id = "sg-redis" }
  }

  assert {
    condition     = length(output.ingress_rules) == 6
    error_message = "The network module must create exactly six ingress rules."
  }

  assert {
    condition = output.ingress_rules == {
      alb_http = {
        source_type              = "cidr_ipv4"
        source                   = "0.0.0.0/0"
        target_security_group_id = "sg-alb"
        from_port                = 80
        to_port                  = 80
        protocol                 = "tcp"
      }
      alb_https = {
        source_type              = "cidr_ipv4"
        source                   = "0.0.0.0/0"
        target_security_group_id = "sg-alb"
        from_port                = 443
        to_port                  = 443
        protocol                 = "tcp"
      }
      api_from_alb = {
        source_type              = "security_group"
        source                   = "sg-alb"
        target_security_group_id = "sg-api"
        from_port                = 4000
        to_port                  = 4000
        protocol                 = "tcp"
      }
      postgres_from_api = {
        source_type              = "security_group"
        source                   = "sg-api"
        target_security_group_id = "sg-postgres"
        from_port                = 5432
        to_port                  = 5432
        protocol                 = "tcp"
      }
      redis_from_api = {
        source_type              = "security_group"
        source                   = "sg-api"
        target_security_group_id = "sg-redis"
        from_port                = 6379
        to_port                  = 6379
        protocol                 = "tcp"
      }
      web_from_alb = {
        source_type              = "security_group"
        source                   = "sg-alb"
        target_security_group_id = "sg-web"
        from_port                = 3000
        to_port                  = 3000
        protocol                 = "tcp"
      }
    }
    error_message = "Ingress must contain only the exact ALB, ECS, PostgreSQL, and Redis rules."
  }
}
