output "state_bucket_name" {
  description = "Future Terraform state bucket name."
  value       = module.bootstrap.state_bucket_name
}

output "github_oidc_role_arn" {
  description = "Restricted GitHub staging OIDC role ARN."
  value       = module.bootstrap.github_oidc_role_arn
}

output "state_kms_key_arn" {
  description = "KMS key ARN for future S3 backend encryption."
  value       = module.bootstrap.state_kms_key_arn
}

output "github_oidc_subject" {
  description = "Exact GitHub OIDC subject accepted by the role."
  value       = module.bootstrap.github_oidc_subject
}

output "state_security" {
  description = "Security contract for future remote state."
  value       = module.bootstrap.state_security
}
