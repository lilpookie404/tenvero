output "vpc_id" {
  description = "VPC identifier."
  value       = aws_vpc.this.id
}

output "vpc_cidr" {
  description = "VPC IPv4 CIDR."
  value       = aws_vpc.this.cidr_block
}

output "public_subnet_ids" {
  description = "Public ALB and ECS subnet identifiers."
  value       = [for zone in var.availability_zones : aws_subnet.public[zone].id]
}

output "isolated_subnet_ids" {
  description = "Isolated RDS and ElastiCache subnet identifiers."
  value       = [for zone in var.availability_zones : aws_subnet.isolated[zone].id]
}

output "security_group_ids" {
  description = "Security groups for the ALB, ECS tasks, and data stores."
  value = {
    alb      = aws_security_group.alb.id
    web      = aws_security_group.web.id
    api      = aws_security_group.api.id
    postgres = aws_security_group.postgres.id
    redis    = aws_security_group.redis.id
  }
}

output "ingress_contract" {
  description = "Source security-group contract for application and data ingress."
  value = {
    web_source      = aws_vpc_security_group_ingress_rule.web_from_alb.referenced_security_group_id
    api_source      = aws_vpc_security_group_ingress_rule.api_from_alb.referenced_security_group_id
    postgres_source = aws_vpc_security_group_ingress_rule.postgres_from_api.referenced_security_group_id
    redis_source    = aws_vpc_security_group_ingress_rule.redis_from_api.referenced_security_group_id
  }
}
