output "media_bucket_name" {
  description = "Private media bucket name."
  value       = aws_s3_bucket.media.id
}

output "media_bucket_arn" {
  description = "Private media bucket ARN."
  value       = aws_s3_bucket.media.arn
}

output "media_kms_key_arn" {
  description = "KMS key ARN for private media encryption."
  value       = aws_kms_key.media.arn
}

output "cloudfront_url" {
  description = "CloudFront HTTPS URL for private media delivery."
  value       = "https://${aws_cloudfront_distribution.media.domain_name}"
}

output "alb_logs_bucket_name" {
  description = "ALB access-log bucket name."
  value       = aws_s3_bucket.alb_logs.id
  depends_on  = [aws_s3_bucket_policy.alb_logs]
}

output "security" {
  description = "Privacy, encryption, versioning, and HTTPS contract for media storage."
  value = {
    media_versioning_enabled = aws_s3_bucket_versioning.media.versioning_configuration[0].status == "Enabled"
    media_encryption         = one(one(aws_s3_bucket_server_side_encryption_configuration.media.rule).apply_server_side_encryption_by_default).sse_algorithm
    media_public_blocked = alltrue([
      aws_s3_bucket_public_access_block.media.block_public_acls,
      aws_s3_bucket_public_access_block.media.block_public_policy,
      aws_s3_bucket_public_access_block.media.ignore_public_acls,
      aws_s3_bucket_public_access_block.media.restrict_public_buckets,
    ])
    viewer_protocol_policy = aws_cloudfront_distribution.media.default_cache_behavior[0].viewer_protocol_policy
  }
}
