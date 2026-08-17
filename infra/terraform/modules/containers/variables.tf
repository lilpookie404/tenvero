variable "name" {
  description = "Name prefix for container resources."
  type        = string
}

variable "aws_region" {
  description = "AWS region injected into container configuration."
  type        = string
}

variable "vpc_id" {
  description = "VPC identifier for the load-balancer target groups."
  type        = string
}

variable "public_subnet_ids" {
  description = "Public subnets used by the ALB and public-IP Fargate tasks."
  type        = list(string)
}

variable "security_group_ids" {
  description = "ALB, web, and API security-group identifiers."
  type = object({
    alb = string
    web = string
    api = string
  })
}

variable "alb_certificate_arn" {
  description = "ACM certificate ARN supplied only when future deployment is approved."
  type        = string
}

variable "app_hostname" {
  description = "Approved hostname covered by the ALB certificate."
  type        = string
}

variable "alb_logs_bucket_name" {
  description = "S3 bucket for ALB access logs."
  type        = string
}

variable "web_log_group_name" {
  description = "CloudWatch log group for the web task."
  type        = string
}

variable "api_log_group_name" {
  description = "CloudWatch log group for the API and ClamAV containers."
  type        = string
}

variable "database_endpoint" {
  description = "PostgreSQL hostname injected into the API task."
  type        = string
}

variable "database_port" {
  description = "PostgreSQL port injected into the API task."
  type        = number
}

variable "api_runtime_secret_arn" {
  description = "Secrets Manager ARN containing future API runtime values."
  type        = string
}

variable "api_runtime_kms_key_arn" {
  description = "KMS key ARN used by the API runtime secret."
  type        = string
}

variable "cache_endpoint" {
  description = "Redis hostname injected into the API task."
  type        = string
}

variable "cache_port" {
  description = "Redis port injected into the API task."
  type        = number
}

variable "media_bucket_name" {
  description = "Private media bucket injected into the API task."
  type        = string
}

variable "media_bucket_arn" {
  description = "Private media bucket ARN used by the API task role."
  type        = string
}

variable "media_kms_key_arn" {
  description = "KMS key ARN used to encrypt private media objects."
  type        = string
}

variable "tags" {
  description = "Tags applied to container resources."
  type        = map(string)
  default     = {}
}
