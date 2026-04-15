.PHONY: dev dev-docker stop build install db-migrate db-reset db-status logs clean help

# Default target
help:
	@echo "Interview Prep MS — Available Commands"
	@echo ""
	@echo "  make dev          Start frontend + backend locally (requires Java 21 + Node 20)"
	@echo "  make dev-docker   Start PostgreSQL via Docker, run frontend + backend locally"
	@echo "  make stop         Stop all running services"
	@echo ""
	@echo "  make build        Build both applications"
	@echo "  make install      Install all dependencies"
	@echo ""
	@echo "  make db-migrate   Run pending Flyway migrations"
	@echo "  make db-reset     Reset database (DESTRUCTIVE)"
	@echo "  make db-status    Show migration status"
	@echo ""
	@echo "  make logs         Tail Docker logs"
	@echo "  make clean        Remove build artifacts"

# Start just PostgreSQL in Docker, run apps locally
dev-docker:
	docker compose -f docker-compose.dev.yml up -d
	@echo "PostgreSQL started on localhost:5434"
	@$(MAKE) _start-local

# Start everything locally (PostgreSQL must be running)
dev:
	@$(MAKE) _start-local

_start-local:
	@echo "Starting backend on :8080 and frontend on :3000..."
	@cd backend && mvn spring-boot:run & \
	 cd frontend && npm run dev & \
	 wait

# Full Docker stack
docker-up:
	docker compose up --build -d

docker-down:
	docker compose down

stop:
	@pkill -f "spring-boot:run" 2>/dev/null || true
	@pkill -f "next dev" 2>/dev/null || true
	@docker compose -f docker-compose.dev.yml down 2>/dev/null || true
	@echo "All services stopped."

build:
	cd backend && mvn clean package -DskipTests
	cd frontend && npm run build

install:
	cd frontend && npm install
	cd backend && mvn dependency:resolve

# Database commands (uses local psql against Docker postgres)
db-migrate:
	cd backend && mvn flyway:migrate

db-reset:
	@echo "WARNING: This will DROP and recreate the interview_prep database!"
	@read -p "Type 'yes' to confirm: " confirm && [ "$$confirm" = "yes" ]
	cd backend && mvn flyway:clean flyway:migrate

db-status:
	cd backend && mvn flyway:info

logs:
	docker compose logs -f

clean:
	cd backend && mvn clean
	cd frontend && rm -rf .next node_modules/.cache
