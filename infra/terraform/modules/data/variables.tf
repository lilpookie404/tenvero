variable "name" {
  description = "Name prefix for data resources."
  type        = string
}

variable "isolated_subnet_ids" {
  description = "Isolated subnet identifiers for RDS and ElastiCache."
  type        = list(string)
}

variable "postgres_security_group_id" {
  description = "Security group accepted by PostgreSQL."
  type        = string
}

variable "redis_security_group_id" {
  description = "Security group accepted by Redis."
  type        = string
}

variable "redis_log_group_name" {
  description = "CloudWatch log group for Redis engine and slow logs."
  type        = string
}

variable "database_instance_class" {
  description = "Single-AZ PostgreSQL instance class."
  type        = string
  default     = "db.t4g.micro"
}

variable "redis_node_type" {
  description = "Single-node Redis cache class."
  type        = string
  default     = "cache.t4g.micro"
}

variable "tags" {
  description = "Tags applied to data resources."
  type        = map(string)
  default     = {}
}
