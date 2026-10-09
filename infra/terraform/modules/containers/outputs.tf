output "alb_hostname" {
  description = "Public ALB hostname."
  value       = aws_lb.this.dns_name
}

output "ecr_repositories" {
  description = "ECR repository URLs for the web, API, and ClamAV images."
  value       = { for name, repository in aws_ecr_repository.this : name => repository.repository_url }
}

output "ecs_cluster_name" {
  description = "ECS cluster name."
  value       = aws_ecs_cluster.this.name
}

output "web_service_name" {
  description = "Web ECS service name."
  value       = aws_ecs_service.web.name
}

output "api_service_name" {
  description = "API ECS service name."
  value       = aws_ecs_service.api.name
}

output "staging_contract" {
  description = "HTTPS and single-task sizing contract for staging services."
  value = {
    application_origin = local.application_origin
    image_references   = local.image_references
    smtp_port          = var.smtp_port
    redirect_protocol  = aws_lb_listener.http.default_action[0].redirect[0].protocol
    redirect_port      = aws_lb_listener.http.default_action[0].redirect[0].port
    web_desired_count  = aws_ecs_service.web.desired_count
    api_desired_count  = aws_ecs_service.api.desired_count
  }
}
