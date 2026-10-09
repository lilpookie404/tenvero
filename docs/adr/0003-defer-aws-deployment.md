# ADR 0003: Defer AWS Deployment

- Status: Accepted
- Date: 2026-08-17

## Context

The foundation needs a reviewable staging design and infrastructure safety tests, but Tenvero does not yet have approved funding, a budget, deployment credentials, published images, or an authorized production path. Applying Terraform now would create cost and security obligations prematurely.

## Decision

Terraform remains an unapplied model tested with mocked AWS providers only.

> **Do not run `terraform apply`. Terraform must not be applied until funding is available, a positive monthly budget is approved, and an explicit deployment approval is recorded.**

The repository will not create an AWS account, credentials, cloud resources, custom domain, paid registry, deploy workflow, or registry image during the foundation phase. `pnpm infra:check` may initialize providers and tools, but tests use `mock_provider "aws" {}` and require no AWS credentials.

If deployment is later approved, remote state will use a private, versioned, KMS-encrypted S3 bucket and S3 native lockfiles (`use_lockfile = true`). DynamoDB locking is not part of the design. A separately reviewed bootstrap phase must precede staging, and workload images must be immutable digests.

## Consequences

Infrastructure topology, budget requirements, least-privilege ingress, encryption, and immutable image references can be reviewed and tested without cloud cost. There is deliberately no deploy-capable automation. Approval and operational prerequisites are tracked in the [AWS staging bootstrap runbook](../runbooks/aws-staging-bootstrap.md).
