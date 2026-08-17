terraform {
  backend "s3" {
    key          = "tenvero/staging/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
