output "state_bucket_name" {
  description = "Future Terraform state bucket name."
  value       = aws_s3_bucket.state.id
}

output "github_oidc_role_arn" {
  description = "Restricted GitHub staging OIDC role ARN."
  value       = aws_iam_role.github_staging.arn
}

output "state_kms_key_arn" {
  description = "KMS key ARN for future S3 backend encryption."
  value       = aws_kms_key.state.arn
}

output "github_oidc_subject" {
  description = "Exact GitHub OIDC subject accepted by the role."
  value       = local.github_oidc_subject
}

output "state_security" {
  description = "Security contract for future remote state."
  value = {
    versioning_enabled = aws_s3_bucket_versioning.state.versioning_configuration[0].status == "Enabled"
    encryption         = one(one(aws_s3_bucket_server_side_encryption_configuration.state.rule).apply_server_side_encryption_by_default).sse_algorithm
    public_blocked = alltrue([
      aws_s3_bucket_public_access_block.state.block_public_acls,
      aws_s3_bucket_public_access_block.state.block_public_policy,
      aws_s3_bucket_public_access_block.state.ignore_public_acls,
      aws_s3_bucket_public_access_block.state.restrict_public_buckets,
    ])
  }
}
