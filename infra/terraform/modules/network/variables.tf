variable "name" {
  description = "Name prefix for network resources."
  type        = string
}

variable "vpc_cidr" {
  description = "IPv4 CIDR for the staging VPC."
  type        = string
  default     = "10.20.0.0/16"
}

variable "availability_zones" {
  description = "Exactly two availability zones used by the public and isolated subnet tiers."
  type        = list(string)

  validation {
    condition     = length(var.availability_zones) == 2
    error_message = "Exactly two availability zones are required."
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

variable "tags" {
  description = "Tags applied to network resources."
  type        = map(string)
  default     = {}
}
