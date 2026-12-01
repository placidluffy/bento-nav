#!/usr/bin/env bash
set -euo pipefail

# 由 GitHub Actions 通过 SSH 调用：
#   IMAGE_TAG=<sha> bash /opt/bento-nav/deploy/remote-deploy.sh
# 也支持手动执行：
#   IMAGE_TAG=<sha> bash deploy/remote-deploy.sh

cd /opt/bento-nav

: "${IMAGE_TAG:?IMAGE_TAG is required}"

PREV_FILE="deploy/.previous-image-tag"
PREV_TAG="$(cat "$PREV_FILE" 2>/dev/null || true)"

echo "Deploying ${IMAGE_TAG} (previous: ${PREV_TAG:-none})"

git fetch origin main
git reset --hard origin/main

docker compose --env-file deploy/.env pull
docker compose --env-file deploy/.env up -d --remove-orphans

echo "Waiting for health check..."
for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:8080/ >/dev/null 2>&1; then
    printf '%s\n' "$IMAGE_TAG" > "$PREV_FILE"
    echo "Deploy OK: ${IMAGE_TAG}"
    exit 0
  fi
  sleep 1
done

echo "Health check failed, rolling back..." >&2
if [ -n "$PREV_TAG" ]; then
  IMAGE_TAG="$PREV_TAG" docker compose --env-file deploy/.env up -d --remove-orphans
  echo "Rolled back to ${PREV_TAG}" >&2
else
  echo "No previous tag available; leaving the failed container in place." >&2
fi
exit 1
