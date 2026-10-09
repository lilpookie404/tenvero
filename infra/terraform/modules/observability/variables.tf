variable "name" {
  description = "Name prefix for observability resources."
  type        = string
}

variable "aws_region" {
  description = "AWS region used in service principals and alarm dimensions."
  type        = string
}

variable "vpc_id" {
  description = "VPC identifier for flow logs."
  type        = string
}

variable "ecs_cluster_name" {
  description = "ECS cluster name used by service alarms."
  type        = string
}

variable "web_service_name" {
  description = "Web ECS service name used by alarms."
  type        = string
}

variable "api_service_name" {
  description = "API ECS service name used by alarms."
  type        = string
}

variable "database_identifier" {
  description = "RDS instance identifier used by alarms."
  type        = string
}

variable "cache_identifier" {
  description = "ElastiCache replication-group identifier used by alarms."
  type        = string
}

variable "budget_limit_usd" {
  description = "Required monthly AWS cost budget in USD."
  type        = number

  validation {
    condition     = var.budget_limit_usd > 0
    error_message = "The monthly budget must be greater than zero."
  }
}

variable "budget_alert_email" {
  description = "Email address that receives forecast and actual budget alerts."
  type        = string

  validation {
    condition     = can(regex("^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$", var.budget_alert_email))
    error_message = "The budget alert email must be valid."
  }
}

variable "tags" {
  description = "Tags applied to observability resources."
  type        = map(string)
  default     = {}
}
