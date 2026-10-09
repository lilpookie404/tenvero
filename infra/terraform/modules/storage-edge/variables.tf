variable "name" {
  description = "Name prefix for storage and edge resources."
  type        = string
}

variable "aws_region" {
  description = "AWS region used to scope ALB log-delivery permissions."
  type        = string
}

variable "media_bucket_name" {
  description = "Globally unique name for the private media bucket."
  type        = string
}

variable "alb_logs_bucket_name" {
  description = "Globally unique name for the ALB access-log bucket."
  type        = string
}

variable "tags" {
  description = "Tags applied to storage and edge resources."
  type        = map(string)
  default     = {}
}
