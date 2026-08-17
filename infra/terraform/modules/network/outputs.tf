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
    web_source      = aws_vpc_security_group_ingress_rule.this["web_from_alb"].referenced_security_group_id
    api_source      = aws_vpc_security_group_ingress_rule.this["api_from_alb"].referenced_security_group_id
    postgres_source = aws_vpc_security_group_ingress_rule.this["postgres_from_api"].referenced_security_group_id
    redis_source    = aws_vpc_security_group_ingress_rule.this["redis_from_api"].referenced_security_group_id
  }
}

output "ingress_rules" {
  description = "Complete ingress rule contract, including source type, target, ports, and protocol."
  value = {
    for name, rule in aws_vpc_security_group_ingress_rule.this : name => {
      source_type              = rule.cidr_ipv4 == null ? "security_group" : "cidr_ipv4"
      source                   = rule.cidr_ipv4 == null ? rule.referenced_security_group_id : rule.cidr_ipv4
      target_security_group_id = rule.security_group_id
      from_port                = rule.from_port
      to_port                  = rule.to_port
      protocol                 = rule.ip_protocol
    }
  }
}

output "smtp_egress_contract" {
  description = "Approved SMTP egress CIDR, port, and protocol."
  value = {
    cidr_ipv4 = aws_vpc_security_group_egress_rule.api_smtp.cidr_ipv4
    port      = aws_vpc_security_group_egress_rule.api_smtp.from_port
    protocol  = aws_vpc_security_group_egress_rule.api_smtp.ip_protocol
  }
}
