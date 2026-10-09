mock_provider "aws" {}

run "bootstrap_uses_encrypted_versioned_state_and_restricted_oidc" {
  command = plan

  module {
    source = "../../bootstrap"
  }

  variables {
    state_bucket_name = "tenvero-terraform-state-example"
  }

  assert {
    condition     = module.bootstrap.state_security.versioning_enabled
    error_message = "Future Terraform state must be versioned."
  }

  assert {
    condition     = module.bootstrap.state_security.encryption == "aws:kms" && module.bootstrap.state_security.public_blocked
    error_message = "Future Terraform state must be encrypted."
  }

  assert {
    condition     = output.github_oidc_subject == "repo:lilpookie404/tenvero:environment:staging"
    error_message = "GitHub OIDC must be restricted to the Tenvero repository staging environment."
  }
}
