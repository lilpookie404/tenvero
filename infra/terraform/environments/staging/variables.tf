variable "aws_region" {
  description = "AWS region for the dedicated Tenvero staging account."
  type        = string
  default     = "ap-south-1"

  validation {
    condition     = var.aws_region == "ap-south-1"
    error_message = "Tenvero staging must remain in ap-south-1."
  }
}

variable "project_name" {
  description = "Project name used for resource naming and tags."
  type        = string
  default     = "tenvero"
}

variable "environment" {
  description = "Deployment environment name."
  type        = string
  default     = "staging"

  validation {
    condition     = var.environment == "staging"
    error_message = "This composition models only the staging environment."
  }
}

variable "vpc_cidr" {
  description = "IPv4 CIDR for the two-AZ staging VPC."
  type        = string
  default     = "10.20.0.0/16"
}

variable "availability_zones" {
  description = "Two availability zones in ap-south-1."
  type        = list(string)
  default     = ["ap-south-1a", "ap-south-1b"]

  validation {
    condition     = length(var.availability_zones) == 2 && alltrue([for zone in var.availability_zones : startswith(zone, "ap-south-1")])
    error_message = "Exactly two ap-south-1 availability zones are required."
  }
}

variable "media_bucket_name" {
  description = "Globally unique private media bucket name; override before any approved deployment."
  type        = string
  default     = "tenvero-staging-private-media"
}

variable "alb_logs_bucket_name" {
  description = "Globally unique ALB access-log bucket name; override before any approved deployment."
  type        = string
  default     = "tenvero-staging-alb-access-logs"
}

variable "alb_certificate_arn" {
  description = "ACM certificate ARN supplied only after a staging hostname and funding are approved."
  type        = string

  validation {
    condition     = startswith(var.alb_certificate_arn, "arn:aws:acm:ap-south-1:")
    error_message = "The ALB certificate must be an ap-south-1 ACM certificate ARN."
  }
}

variable "app_hostname" {
  description = "Approved staging hostname covered by the ALB certificate; DNS is managed out of band."
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$", var.app_hostname))
    error_message = "The application hostname must be a valid lowercase DNS hostname."
  }
}

variable "image_digests" {
  description = "Immutable sha256 image digests for the staged web, API, and ClamAV images."
  type = object({
    api    = string
    clamav = string
    web    = string
  })

  validation {
    condition     = alltrue([for digest in values(var.image_digests) : can(regex("^sha256:[0-9a-f]{64}$", digest))])
    error_message = "Every image digest must be a lowercase sha256 digest."
  }
}

variable "smtp_egress_cidr" {
  description = "Approved SMTP provider CIDR reachable from API tasks."
  type        = string

  validation {
    condition     = can(cidrnetmask(var.smtp_egress_cidr))
    error_message = "The SMTP egress source must be a valid IPv4 CIDR."
  }
}

variable "smtp_port" {
  description = "Approved SMTP TLS port reachable from API tasks."
  type        = number

  validation {
    condition     = contains([465, 587], var.smtp_port)
    error_message = "SMTP egress must use implicit TLS port 465 or STARTTLS port 587."
  }
}

variable "budget_limit_usd" {
  description = "Required monthly staging budget in USD."
  type        = number

  validation {
    condition     = var.budget_limit_usd > 0
    error_message = "The monthly budget must be greater than zero."
  }
}

variable "budget_alert_email" {
  description = "Required recipient for forecast and actual budget alerts."
  type        = string

  validation {
    condition     = can(regex("^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$", var.budget_alert_email))
    error_message = "The budget alert email must be valid."
  }
}
