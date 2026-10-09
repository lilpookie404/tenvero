module "bootstrap" {
  source = "../modules/bootstrap"

  state_bucket_name  = var.state_bucket_name
  github_repository  = "lilpookie404/tenvero"
  github_environment = "staging"
  state_key          = "tenvero/staging/terraform.tfstate"
}
