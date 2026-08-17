variable "state_bucket_name" {
  description = "Globally unique S3 bucket name for future Terraform state."
  type        = string
}

variable "github_repository" {
  description = "GitHub owner/repository allowed to assume the OIDC role."
  type        = string
  default     = "lilpookie404/tenvero"
}

variable "github_environment" {
  description = "GitHub environment allowed to assume the OIDC role."
  type        = string
  default     = "staging"
}

variable "state_key" {
  description = "S3 object key for the future staging state file."
  type        = string
  default     = "tenvero/staging/terraform.tfstate"
}

variable "tags" {
  description = "Tags applied to bootstrap resources."
  type        = map(string)
  default     = {}
}
