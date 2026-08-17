output "aws_region" {
  description = "AWS region modeled by this composition."
  value       = var.aws_region
}

output "cloudfront_url" {
  description = "CloudFront HTTPS URL for private media."
  value       = module.storage_edge.cloudfront_url
}

output "alb_hostname" {
  description = "Public application load-balancer hostname."
  value       = module.containers.alb_hostname
}

output "ecr_repositories" {
  description = "ECR repository URLs for web, API, and ClamAV images."
  value       = module.containers.ecr_repositories
}

output "database_endpoint" {
  description = "PostgreSQL hostname."
  value       = module.data.database_endpoint
}

output "cache_endpoint" {
  description = "Redis primary endpoint."
  value       = module.data.cache_endpoint
}

output "media_bucket" {
  description = "Private versioned media bucket name."
  value       = module.storage_edge.media_bucket_name
}
