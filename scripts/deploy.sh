#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
stack=/opt/dockhand/stacks/recipes
url=https://recipes.piard.xyz
# Only publish the paths emitted by this build, never stale preview files.
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
while IFS= read -r path; do
    install -Dm644 "site/$path" "$stage/$path"
done < build/publish.txt
for file in index.html sw.js cookbook.pdf; do
    test -s "$stage/$file"
done
ssh dockarr "cd $stack && docker compose config --quiet && test -d site"
backup=$(ssh dockarr "cd $stack && mktemp -d $stack/before-deploy.XXXXXXXX")
[[ $backup =~ ^/opt/dockhand/stacks/recipes/before-deploy\.[a-zA-Z0-9]{8}$ ]]
ssh dockarr "cp -a $stack/site $backup/"
echo "Backup: dockarr:$backup/site"
rollback() {
    echo "Deployment failed. Restoring $backup/site" >&2
    ssh dockarr "rsync -rc --delete-delay $backup/site/ $stack/site/"
}
trap rollback ERR
rsync -rc --chmod=D755,F644 --perms --delay-updates --delete-delay "$stage/" "dockarr:$stack/site/"
while IFS= read -r path; do
    curl --max-time 20 --fail --silent --show-error "$url/${path%index.html}" | cmp - "$stage/$path"
done < build/publish.txt
trap - ERR
echo "Verified $url/"
ssh dockarr "cd $stack && docker compose ps recipes && docker compose logs --tail 1 recipes"
