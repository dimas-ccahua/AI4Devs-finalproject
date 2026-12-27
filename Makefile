# Atajos de desarrollo local de Nivelia (ver readme.md §1.4).
#
# Requisitos: GNU Make, bash, Node (versión de .nvmrc) y npm, y Docker con
# Compose v2 (`docker compose`). Funciona en macOS, Linux y Windows vía WSL
# (ejecútalo dentro de WSL, con el repositorio en el sistema de archivos de WSL).
#
# Solo usa características de GNU Make 3.81 (la que trae macOS).

SHELL := /bin/bash

# Se puede sustituir para pruebas aisladas, por ejemplo:
#   make setup COMPOSE="docker compose -p otro-proyecto -f docker-compose.yml -f override.yml"
COMPOSE ?= docker compose

.DEFAULT_GOAL := help
# Modelo de la IA local (HU-04): el `AI_MODEL` de backend/.env si existe y, si no,
# el valor por defecto del backend. Se puede sustituir: `make ai-setup AI_MODEL=...`.
AI_MODEL ?= $(or $(shell grep -s '^AI_MODEL=' backend/.env | tail -n 1 | cut -d= -f2- | tr -d '\r'),qwen3:1.7b-q4_K_M)

.PHONY: help setup start ai-setup ai-up

help:
	@echo "make setup  Instala dependencias (npm ci), crea los .env que falten,"
	@echo "            levanta PostgreSQL, genera Prisma y aplica las migraciones."
	@echo "make start  Arranca backend (3001) y frontend (5173). Ctrl+C detiene ambos;"
	@echo "            PostgreSQL sigue en marcha (para pararlo: docker compose down)."
	@echo "            Si la IA local está preparada, levanta también Ollama (sin descargar"
	@echo "            nada); si no lo está, avisa y arranca igual."
	@echo "make ai-setup  Prepara la IA local de las sugerencias (HU-04): levanta Ollama en"
	@echo "            Docker y descarga el modelo si falta (~1,4 GB). Es la única orden que"
	@echo "            descarga modelos. Para pararlo: docker compose --profile ai stop ollama."

setup:
	@command -v docker >/dev/null 2>&1 || { echo "Falta docker: instala Docker (con Compose v2)." >&2; exit 1; }
	@command -v npm >/dev/null 2>&1 || { echo "Falta npm: instala Node (versión de .nvmrc)." >&2; exit 1; }
	@echo "==> Instalando dependencias (npm ci borra y recrea node_modules: detén antes los servidores de desarrollo)"
	cd backend && npm ci
	cd frontend && npm ci
	@echo "==> Preparando los .env (los existentes no se sobrescriben)"
	@for f in .env backend/.env frontend/.env; do \
		if [ -e "$$f" ]; then \
			echo "$$f ya existe: se conserva"; \
		else \
			cp "$$f.example" "$$f" && echo "$$f creado desde $$f.example"; \
		fi; \
	done
	@echo "(Los .env nuevos traen contraseñas de ejemplo: cámbialas en .env y backend/.env si lo necesitas; deben coincidir.)"
	@echo "==> Levantando PostgreSQL (desarrollo 5432, pruebas 5433)"
	$(COMPOSE) up -d --wait
	@echo "==> Generando el cliente de Prisma"
	cd backend && npx prisma generate
	@echo "==> Aplicando las migraciones (desarrollo)"
	cd backend && npx prisma migrate deploy
	@echo "==> Aplicando las migraciones (pruebas)"
	cd backend && DATABASE_URL="$$(grep '^DATABASE_URL_TEST=' .env | tr -d '\r' | cut -d= -f2-)" npx prisma migrate deploy
	@echo "==> Listo. Arranca la aplicación con: make start"

# Prepara la IA local (HU-04). Es la ÚNICA orden que descarga la imagen de Ollama
# y el modelo. No toca un Ollama instalado en el equipo (el 11434): el contenedor
# publica el puerto OLLAMA_PORT (por defecto 11435) solo en 127.0.0.1.
ai-setup:
	@command -v docker >/dev/null 2>&1 || { echo "Falta docker: instala Docker (con Compose v2)." >&2; exit 1; }
	@echo "==> Levantando Ollama (solo 127.0.0.1; el Ollama del equipo, si existe, no se toca)"
	$(COMPOSE) --profile ai up -d --wait ollama
	@if $(COMPOSE) --profile ai exec -T ollama ollama list | awk 'NR>1 {print $$1}' | grep -qxF '$(AI_MODEL)'; then \
		echo "==> El modelo $(AI_MODEL) ya está descargado: no se descarga otra vez"; \
	else \
		echo "==> Descargando el modelo $(AI_MODEL) (~1,4 GB)"; \
		$(COMPOSE) --profile ai exec -T ollama ollama pull '$(AI_MODEL)'; \
	fi
	@echo "==> IA preparada. Arranca la aplicación con: make start"

# Levanta Ollama ya preparado para `make start`. Nunca descarga la imagen ni el
# modelo (`--pull never`) y NUNCA falla: sin Docker, sin imagen, sin Ollama o sin
# el modelo solo avisa. Sin la IA, solo las sugerencias quedan indisponibles.
ai-up:
	@if ! command -v docker >/dev/null 2>&1; then \
		echo "==> IA: falta docker. Las sugerencias no estarán disponibles (preparación: make ai-setup)."; \
	elif ! $(COMPOSE) --profile ai up -d --wait --pull never ollama >/dev/null 2>&1; then \
		echo "==> IA: no se pudo levantar Ollama (¿falta prepararlo?). Las sugerencias no estarán disponibles; para prepararlo: make ai-setup"; \
	elif ! $(COMPOSE) --profile ai exec -T ollama ollama list 2>/dev/null | awk 'NR>1 {print $$1}' | grep -qxF '$(AI_MODEL)'; then \
		echo "==> IA: falta el modelo $(AI_MODEL). Las sugerencias no estarán disponibles; para descargarlo: make ai-setup"; \
	else \
		echo "==> IA: Ollama listo con $(AI_MODEL)"; \
	fi

start:
	@for f in backend/.env frontend/.env; do \
		[ -f "$$f" ] || { echo "Falta $$f: ejecuta 'make setup' primero." >&2; exit 1; }; \
	done
	@[ -d backend/node_modules ] && [ -d frontend/node_modules ] || { echo "Faltan dependencias: ejecuta 'make setup' primero." >&2; exit 1; }
	@$(MAKE) --no-print-directory ai-up
	@echo "==> Backend en http://localhost:3001 y frontend en http://localhost:5173 (Ctrl+C detiene ambos; PostgreSQL no se toca)"
	@set -m; \
	(cd backend && exec npm run start:dev) & b=$$!; \
	(cd frontend && exec npm run dev) & f=$$!; \
	set +m; \
	stop() { \
		trap '' INT TERM; \
		kill -TERM -- -$$b -$$f 2>/dev/null; \
		for i in 1 2 3 4 5 6 7 8 9 10; do \
			kill -0 -- -$$b 2>/dev/null || kill -0 -- -$$f 2>/dev/null || return 0; \
			sleep 1; \
		done; \
		kill -KILL -- -$$b -$$f 2>/dev/null; \
		return 0; \
	}; \
	trap 'stop; echo; echo "==> Backend y frontend detenidos. PostgreSQL sigue en marcha."; exit 0' INT TERM; \
	while kill -0 $$b 2>/dev/null && kill -0 $$f 2>/dev/null; do sleep 1 & wait $$!; done; \
	stop; \
	echo "==> Uno de los dos procesos terminó; se detuvo el otro." >&2; \
	exit 1
