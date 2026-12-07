# bof3-status front door: npm wrapped in the verbs every bof3 project shares. Needs GNU make and Node.js (.node-version).

SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.DEFAULT_GOAL := help

.PHONY: help setup doctor build test format lint check clean distclean need-node

help: ## List the targets (default).
	@echo "bof3-status: the progress site (npm)"
	@awk -F':.*## ' '/^[a-z-]+:.*## /{printf "  %-14s %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo "Variables: CHECK=1 (format: verify only)."

need-node:
	@command -v npm >/dev/null 2>&1 || { echo "make: Node.js and npm are missing. Install Node 26: https://nodejs.org/" >&2; exit 1; }

# Dependencies install once, and again when package-lock.json changes.
node_modules/.package-lock.json: package-lock.json | need-node
	npm ci --prefer-offline --no-audit --no-fund

setup: need-node ## Install the locked npm dependencies.
	npm ci --prefer-offline --no-audit --no-fund

doctor: ## List the host tools the targets need and which are missing.
	@m=0; for t in node npm; do \
	  if command -v $$t >/dev/null 2>&1; then printf '  ok       %s\n' $$t; else printf '  MISSING  %s\n' $$t; m=1; fi; done; \
	  [ $$m = 0 ] || { echo "make: install the missing tools (see README.md#requirements)" >&2; exit 1; }

build: node_modules/.package-lock.json ## Build the site and the pictures into site/.
	npm run build

test: node_modules/.package-lock.json ## Run the unit tests.
	npm test

format: node_modules/.package-lock.json ## Format with dprint; CHECK=1 only verifies.
	npx --no-install dprint $(if $(filter 1,$(CHECK)),check,fmt)

lint: node_modules/.package-lock.json ## Type-check with tsc.
	npm run lint

check: node_modules/.package-lock.json ## The full gate: dprint, tsc, licenses, build and tests.
	npm run check

clean: ## Remove the built site and the Vite cache.
	rm -rf site node_modules/.vite

distclean: clean ## Also remove node_modules.
	rm -rf node_modules
