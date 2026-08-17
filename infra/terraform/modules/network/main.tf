resource "aws_vpc" "this" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = merge(var.tags, { Name = var.name })
}

resource "aws_internet_gateway" "this" {
  vpc_id = aws_vpc.this.id

  tags = merge(var.tags, { Name = "${var.name}-igw" })
}

# ECS tasks intentionally use public IPs because the required topology has no NAT Gateway.
#trivy:ignore:AVD-AWS-0164
resource "aws_subnet" "public" {
  for_each = { for index, zone in var.availability_zones : zone => index }

  vpc_id                  = aws_vpc.this.id
  availability_zone       = each.key
  cidr_block              = cidrsubnet(var.vpc_cidr, 4, each.value)
  map_public_ip_on_launch = true

  tags = merge(var.tags, {
    Name = "${var.name}-public-${each.value + 1}"
    Tier = "public"
  })
}

resource "aws_subnet" "isolated" {
  for_each = { for index, zone in var.availability_zones : zone => index }

  vpc_id                  = aws_vpc.this.id
  availability_zone       = each.key
  cidr_block              = cidrsubnet(var.vpc_cidr, 4, each.value + 8)
  map_public_ip_on_launch = false

  tags = merge(var.tags, {
    Name = "${var.name}-isolated-${each.value + 1}"
    Tier = "isolated"
  })
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.this.id

  tags = merge(var.tags, { Name = "${var.name}-public" })
}

resource "aws_route" "internet" {
  route_table_id         = aws_route_table.public.id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.this.id
}

resource "aws_route_table_association" "public" {
  for_each = aws_subnet.public

  subnet_id      = each.value.id
  route_table_id = aws_route_table.public.id
}

resource "aws_route_table" "isolated" {
  vpc_id = aws_vpc.this.id

  tags = merge(var.tags, { Name = "${var.name}-isolated" })
}

resource "aws_route_table_association" "isolated" {
  for_each = aws_subnet.isolated

  subnet_id      = each.value.id
  route_table_id = aws_route_table.isolated.id
}

resource "aws_security_group" "alb" {
  name_prefix            = "${var.name}-alb-"
  description            = "Public HTTPS entry point"
  vpc_id                 = aws_vpc.this.id
  revoke_rules_on_delete = true

  tags = merge(var.tags, { Name = "${var.name}-alb" })
}

resource "aws_security_group" "web" {
  name_prefix            = "${var.name}-web-"
  description            = "Web ECS tasks"
  vpc_id                 = aws_vpc.this.id
  revoke_rules_on_delete = true

  tags = merge(var.tags, { Name = "${var.name}-web" })
}

resource "aws_security_group" "api" {
  name_prefix            = "${var.name}-api-"
  description            = "API ECS tasks"
  vpc_id                 = aws_vpc.this.id
  revoke_rules_on_delete = true

  tags = merge(var.tags, { Name = "${var.name}-api" })
}

resource "aws_security_group" "postgres" {
  name_prefix            = "${var.name}-postgres-"
  description            = "PostgreSQL reachable only from API ECS tasks"
  vpc_id                 = aws_vpc.this.id
  revoke_rules_on_delete = true

  tags = merge(var.tags, { Name = "${var.name}-postgres" })
}

resource "aws_security_group" "redis" {
  name_prefix            = "${var.name}-redis-"
  description            = "Redis reachable only from API ECS tasks"
  vpc_id                 = aws_vpc.this.id
  revoke_rules_on_delete = true

  tags = merge(var.tags, { Name = "${var.name}-redis" })
}

locals {
  security_groups = {
    alb      = aws_security_group.alb.id
    api      = aws_security_group.api.id
    postgres = aws_security_group.postgres.id
    redis    = aws_security_group.redis.id
    web      = aws_security_group.web.id
  }
  ingress_rules = {
    alb_http = {
      target_security_group = "alb"
      description           = "Redirect public HTTP to HTTPS"
      cidr_ipv4             = "0.0.0.0/0"
      source_security_group = null
      from_port             = 80
      to_port               = 80
      protocol              = "tcp"
    }
    alb_https = {
      target_security_group = "alb"
      description           = "Public HTTPS"
      cidr_ipv4             = "0.0.0.0/0"
      source_security_group = null
      from_port             = 443
      to_port               = 443
      protocol              = "tcp"
    }
    web_from_alb = {
      target_security_group = "web"
      description           = "Web traffic from the ALB"
      cidr_ipv4             = null
      source_security_group = "alb"
      from_port             = 3000
      to_port               = 3000
      protocol              = "tcp"
    }
    api_from_alb = {
      target_security_group = "api"
      description           = "API traffic from the ALB"
      cidr_ipv4             = null
      source_security_group = "alb"
      from_port             = 4000
      to_port               = 4000
      protocol              = "tcp"
    }
    postgres_from_api = {
      target_security_group = "postgres"
      description           = "PostgreSQL from API tasks"
      cidr_ipv4             = null
      source_security_group = "api"
      from_port             = 5432
      to_port               = 5432
      protocol              = "tcp"
    }
    redis_from_api = {
      target_security_group = "redis"
      description           = "Redis from API tasks"
      cidr_ipv4             = null
      source_security_group = "api"
      from_port             = 6379
      to_port               = 6379
      protocol              = "tcp"
    }
  }
}

resource "aws_vpc_security_group_ingress_rule" "this" {
  for_each = local.ingress_rules

  security_group_id            = local.security_groups[each.value.target_security_group]
  description                  = each.value.description
  cidr_ipv4                    = each.value.cidr_ipv4
  referenced_security_group_id = each.value.source_security_group == null ? null : local.security_groups[each.value.source_security_group]
  from_port                    = each.value.from_port
  to_port                      = each.value.to_port
  ip_protocol                  = each.value.protocol
}

resource "aws_vpc_security_group_egress_rule" "alb_to_web" {
  security_group_id            = aws_security_group.alb.id
  description                  = "ALB to web tasks"
  referenced_security_group_id = aws_security_group.web.id
  from_port                    = 3000
  to_port                      = 3000
  ip_protocol                  = "tcp"
}

resource "aws_vpc_security_group_egress_rule" "alb_to_api" {
  security_group_id            = aws_security_group.alb.id
  description                  = "ALB to API tasks"
  referenced_security_group_id = aws_security_group.api.id
  from_port                    = 4000
  to_port                      = 4000
  ip_protocol                  = "tcp"
}

# Port-limited HTTPS egress is required for AWS APIs without a NAT Gateway.
#trivy:ignore:AVD-AWS-0104
resource "aws_vpc_security_group_egress_rule" "web_https" {
  security_group_id = aws_security_group.web.id
  description       = "HTTPS for AWS APIs and application dependencies"
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 443
  to_port           = 443
  ip_protocol       = "tcp"
}

# Port-limited HTTPS egress is required for AWS APIs without a NAT Gateway.
#trivy:ignore:AVD-AWS-0104
resource "aws_vpc_security_group_egress_rule" "api_https" {
  security_group_id = aws_security_group.api.id
  description       = "HTTPS for AWS APIs and application dependencies"
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 443
  to_port           = 443
  ip_protocol       = "tcp"
}

resource "aws_vpc_security_group_egress_rule" "web_dns_udp" {
  security_group_id = aws_security_group.web.id
  description       = "DNS within the VPC"
  cidr_ipv4         = var.vpc_cidr
  from_port         = 53
  to_port           = 53
  ip_protocol       = "udp"
}

resource "aws_vpc_security_group_egress_rule" "api_dns_udp" {
  security_group_id = aws_security_group.api.id
  description       = "DNS within the VPC"
  cidr_ipv4         = var.vpc_cidr
  from_port         = 53
  to_port           = 53
  ip_protocol       = "udp"
}

resource "aws_vpc_security_group_egress_rule" "api_to_postgres" {
  security_group_id            = aws_security_group.api.id
  description                  = "API tasks to PostgreSQL"
  referenced_security_group_id = aws_security_group.postgres.id
  from_port                    = 5432
  to_port                      = 5432
  ip_protocol                  = "tcp"
}

resource "aws_vpc_security_group_egress_rule" "api_to_redis" {
  security_group_id            = aws_security_group.api.id
  description                  = "API tasks to Redis"
  referenced_security_group_id = aws_security_group.redis.id
  from_port                    = 6379
  to_port                      = 6379
  ip_protocol                  = "tcp"
}

resource "aws_vpc_security_group_egress_rule" "api_smtp" {
  security_group_id = aws_security_group.api.id
  description       = "SMTP TLS to the approved provider network"
  cidr_ipv4         = var.smtp_egress_cidr
  from_port         = var.smtp_port
  to_port           = var.smtp_port
  ip_protocol       = "tcp"
}
