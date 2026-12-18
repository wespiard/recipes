# Wes's Recipes

Run `make preview` and visit http://127.0.0.1:8765/ on this computer.
Run `make build` after editing a recipe. Requires Python 3.10+, the packages in
requirements.txt, latexmk, pdflatex and the cuisine package.

Each recipes/*.yaml file defines a recipe. Ingredient rows contain quantity,
unit and name. Use decimal strings, en dashes for ranges and an empty string
for unspecified amounts. Repeated ingredients with identical names and units
are totaled. A name ending in "per serving" keeps its amount when scaling.
The optional basis lists ingredients by name before the first comma.

The site and site/cookbook.pdf are generated from YAML. The original root
recipes.tex and recipes.pdf remain as a snapshot for comparison. Only site/
is intended for serving. TeX intermediates are under build/. Use trusted
recipe sources. Method prose is static, so use relative amounts in steps.
For offline caching and screen wake lock, use localhost or HTTPS.

## Publish to the LAN

Run `make deploy` from the repository on wes-pc. This builds first, backs
up the current site on Dockarr, syncs the generated files (including removal
of retired pages), then checks every published file over LAN HTTPS.
It requires SSH access to dockarr, rsync on both hosts, curl and cmp.
A failed sync or content check triggers a restore from the printed backup.
Keep only generated content in the remote site directory. Backups remain
under /opt/dockhand/stacks/recipes/before-deploy.* on Dockarr.
Neither `make build` nor `make preview` publishes anything.

Add `scale_by: true` at the top level of a recipe to show the **Scale by**
ingredient selector and custom amount. Omit it or set it to `false` to hide
those fields. Batch presets and weight units work independently.
