variable "REGISTRY" {
  default = "cineindex"
}

variable "TAG" {
  default = "latest"
}

group "default" {
  targets = ["backend", "frontend"]
}

target "backend" {
  context    = "./app/backend"
  dockerfile = "Dockerfile"
  tags       = ["${REGISTRY}/backend:${TAG}"]
}

target "frontend" {
  context    = "./app/frontend"
  dockerfile = "Dockerfile"
  args = {
    VITE_API_BASE_URL = ""
  }
  tags = ["${REGISTRY}/frontend:${TAG}"]
}
