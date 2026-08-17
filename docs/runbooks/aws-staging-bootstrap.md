# AWS Staging Bootstrap and Deployment Readiness

> **STOP — NO TERRAFORM APPLY:** This repository only models the future AWS staging environment. Terraform must not be applied until funding is available, a positive monthly budget has been approved, and explicit deployment approval exists. Do not create an AWS account, credentials, cloud resources, custom domain, paid registry, deploy workflow, or registry image from this runbook.

## Current safe workflow

Task 9 requires no AWS account, credential, or network access to AWS. Run the complete local gate with:

```bash
pnpm infra:check
```

The gate uses Terraform `1.15.8`, AWS provider `6.57.1`, TFLint AWS ruleset `0.48.0`, and mocked provider tests. It formats, initializes with the backend disabled, validates, tests, lints, and scans the configuration. If native tools are absent, the script uses pinned Docker images.

The safe gate executes `terraform init -backend=false`, `terraform validate`, and `terraform test`; it never plans against or applies to AWS. Every `.tftest.hcl` provider is mocked. Provider/tool downloads may require ordinary registry network access, but no AWS credential is required or read.

Do not add credentials to `.env`, shell history, Terraform variables, GitHub secrets, or state for this phase. If `pnpm infra:check` asks for AWS credentials or attempts an AWS API call, stop and investigate rather than supplying credentials.

## Approval prerequisites

Before any future cloud-changing review, record all of the following outside this repository:

1. A dedicated Tenvero AWS account with billing contacts, MFA, and organization-level controls.
2. An approved positive `budget_limit_usd` and a monitored `budget_alert_email`.
3. A globally unique state bucket name, media bucket name, and ALB log bucket name.
4. An approved staging hostname and an ACM certificate in `ap-south-1`.
5. A reviewed image publication process for the web, API, and ClamAV ECR repositories.
6. A security review of the GitHub role permissions before adding any service-management access.
7. An out-of-band API runtime secret version containing `DATABASE_URL`, TLS-enabled `REDIS_URL`, and `SMTP_HOST`. Terraform intentionally models only the encrypted secret container so no value enters configuration or state; S3 uses the ECS task role credential chain and the approved SMTP port is injected directly from Terraform.
8. Immutable `sha256` digests for the published web, API, and ClamAV images. Mutable environment tags are not accepted.
9. The approved SMTP provider IPv4 CIDR and TLS port (`465` or `587`) for constrained API-task egress.

No credential, account identifier, certificate, domain, or real bucket name is committed here.

## Bootstrap design

The separate `infra/terraform/bootstrap` composition models a private, versioned S3 state bucket encrypted by a rotating customer-managed KMS key. Its lifecycle prevents accidental destruction. The future staging backend uses the S3 native `.tflock` object via `use_lockfile = true`; DynamoDB locking is intentionally absent.

The modeled GitHub OIDC trust accepts only:

- Repository: `lilpookie404/tenvero`
- GitHub environment: `staging`
- Subject: `repo:lilpookie404/tenvero:environment:staging`
- Audience: `sts.amazonaws.com`

The bootstrap role currently has state, native lockfile, and state-KMS-key access only. This repository has no deploy workflow. Any future service-management policy must be separately reviewed and must retain the repository and environment restrictions above. Future backend configuration must receive both the approved bucket name and the `state_kms_key_arn` output.

## Staging topology

- Region: `ap-south-1` in the dedicated account.
- Network: one VPC across two availability zones. ALB and ECS tasks use public subnets; RDS and ElastiCache use isolated subnets. There is no NAT Gateway.
- Compute: one web Fargate task and one API Fargate task. ClamAV runs as an essential API-task sidecar.
- Data: encrypted, private, single-AZ PostgreSQL and one Redis node with encryption at rest and in transit.
- Storage and edge: a private, versioned media bucket served through a CloudFront HTTPS hostname, plus private versioned ALB logs.
- Security groups: web and API ingress originates only from the ALB security group. PostgreSQL and Redis ingress originates only from the API ECS security group.
- Operations: immutable encrypted ECR repositories, AWS-managed database credentials in Secrets Manager, KMS-encrypted CloudWatch logs, VPC flow logs, CPU alarms, and required forecast/actual budget alerts.

## Future execution sequence

There is no executable deployment procedure in the foundation phase. After every prerequisite is approved, a separately reviewed runbook may authorize a human operator to review the bootstrap plan, create bootstrap resources under break-glass controls, configure the partial S3 backend with the approved bucket name and KMS key, and then review the staging plan. The state bootstrap and staging composition remain separate to avoid a backend dependency cycle.

Stop immediately if a plan contains a NAT Gateway, public database or bucket, more than one web/API task, more than one Redis node, a second RDS availability zone, an unrestricted GitHub OIDC subject, or a non-positive budget.

Do not infer approval from the presence of Terraform files, passing mocked tests, or this future sequence. Until all prerequisites are recorded, `terraform apply` remains prohibited.

## Required staging outputs

The composition exposes the CloudFront URL, ALB hostname, three ECR repository URLs, PostgreSQL endpoint, Redis endpoint, and media bucket name. These values remain planned outputs until a separately approved deployment phase.
