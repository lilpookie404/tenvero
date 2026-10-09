output "ecs_web_log_group_name" {
  description = "Web ECS CloudWatch log-group name."
  value       = aws_cloudwatch_log_group.ecs_web.name
}

output "ecs_api_log_group_name" {
  description = "API ECS CloudWatch log-group name."
  value       = aws_cloudwatch_log_group.ecs_api.name
}

output "redis_log_group_name" {
  description = "Redis CloudWatch log-group name."
  value       = aws_cloudwatch_log_group.redis.name
}

output "monthly_budget_limit" {
  description = "Configured monthly AWS budget in USD."
  value       = aws_budgets_budget.monthly.limit_amount
}
