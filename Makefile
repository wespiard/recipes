.PHONY: build preview
build:
	python3 scripts/build.py

preview: build
	python3 -m http.server 8765 --bind 127.0.0.1 --directory site

.PHONY: deploy
deploy: build
	bash scripts/deploy.sh
