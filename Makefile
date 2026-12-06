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
.PHONY: help setup start

help:
	@echo "make setup  Instala dependencias (npm ci), crea los .env que falten,"
	@echo "            levanta PostgreSQL, genera Prisma y aplica las migraciones."
	@echo "make start  Arranca backend (3001) y frontend (5173). Ctrl+C detiene ambos;"
	@echo "            PostgreSQL sigue en marcha (para pararlo: docker compose down)."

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

start:
	@for f in backend/.env frontend/.env; do \
		[ -f "$$f" ] || { echo "Falta $$f: ejecuta 'make setup' primero." >&2; exit 1; }; \
	done
	@[ -d backend/node_modules ] && [ -d frontend/node_modules ] || { echo "Faltan dependencias: ejecuta 'make setup' primero." >&2; exit 1; }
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
