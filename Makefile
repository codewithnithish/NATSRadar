.DEFAULT_GOAL := help
VERSION ?= dev

.PHONY: help nats seed seed-streams seed-stream dev-api dev-web web build test vet fmt clean docker-build docker-up docker-down helm-lint helm-package

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-14s %s\n", $$1, $$2}'

nats: ## Run a local NATS server with JetStream (data in .data/nats)
	nats-server -js -sd .data/nats -m 8222

seed: ## Create demo streams, consumers, KV stores and Object stores on local NATS
	go run ./cmd/natsradar-seed

seed-streams: ## Create multi-subject test streams (for subject chip folding & browsing)
	go run ./cmd/natsradar-seed -test-streams

seed-stream: ## Create a custom stream (usage: make seed-stream NAME=my_stream SUBJECTS="a.b,c.d")
	go run ./cmd/natsradar-seed -stream "$(NAME)" -subjects "$(SUBJECTS)"

dev-api: ## Run the Go server on :8080 (serves the last built UI)
	go run ./cmd/natsradar

dev-web: ## Run the React dev server on :5173 (proxies /api to :8080)
	cd web && npm install && npm run dev

web: ## Build the React app and copy it into the Go embed directory
	cd web && npm ci && npm run build
	find internal/webui/dist -mindepth 1 ! -name .gitkeep -delete
	cp -R web/dist/. internal/webui/dist/

build: web ## Build the single binary at bin/natsradar
	go build -trimpath -ldflags "-s -w -X main.version=$(VERSION)" -o bin/natsradar ./cmd/natsradar

docker-build: ## Build the NATSRadar Docker image
	docker build -t natsradar -f docker/Dockerfile .

docker-up: ## Start the full NATS + NATSRadar stack with Docker Compose
	docker compose -f docker/docker-compose.yml up -d

docker-down: ## Stop the Docker Compose stack
	docker compose -f docker/docker-compose.yml down

helm-lint: ## Lint the NATSRadar Helm Chart
	helm lint k8s/charts/natsradar

helm-package: ## Package the NATSRadar Helm Chart
	helm package k8s/charts/natsradar -d k8s/charts/

test: ## Run Go tests (starts an in-process NATS server)
	go test ./...

vet: ## Static checks for Go and TypeScript
	go vet ./...
	cd web && npm run typecheck

fmt: ## Format Go code
	gofmt -w cmd internal

clean: ## Remove build output and local NATS data
	rm -rf bin .data web/dist
	find internal/webui/dist -mindepth 1 ! -name .gitkeep -delete
