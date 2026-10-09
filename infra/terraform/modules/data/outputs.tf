output "database_endpoint" {
  description = "PostgreSQL hostname."
  value       = aws_db_instance.postgres.address
}

output "database_port" {
  description = "PostgreSQL port."
  value       = aws_db_instance.postgres.port
}

output "database_secret_arn" {
  description = "AWS-managed Secrets Manager ARN for the PostgreSQL master credential."
  value       = aws_db_instance.postgres.master_user_secret[0].secret_arn
  sensitive   = true
}

output "api_runtime_secret_arn" {
  description = "Secrets Manager ARN for future API runtime values."
  value       = aws_secretsmanager_secret.api_runtime.arn
}

output "api_runtime_kms_key_arn" {
  description = "KMS key ARN for future API runtime values."
  value       = aws_kms_key.secrets.arn
}

output "cache_endpoint" {
  description = "Redis primary endpoint."
  value       = aws_elasticache_replication_group.redis.primary_endpoint_address
}

output "cache_port" {
  description = "Redis port."
  value       = aws_elasticache_replication_group.redis.port
}

output "security" {
  description = "Encryption, isolation, and sizing contract for staging data stores."
  value = {
    database_storage_encrypted = aws_db_instance.postgres.storage_encrypted
    database_public            = aws_db_instance.postgres.publicly_accessible
    database_multi_az          = aws_db_instance.postgres.multi_az
    cache_at_rest_encrypted    = aws_elasticache_replication_group.redis.at_rest_encryption_enabled
    cache_in_transit_encrypted = aws_elasticache_replication_group.redis.transit_encryption_enabled
    cache_node_count           = aws_elasticache_replication_group.redis.num_cache_clusters
  }
}
