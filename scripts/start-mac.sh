#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
container_name="prelegal-app"
running="$(docker ps --filter "name=^/${container_name}$" --filter "status=running" --format '{{.Names}}')"

if [ "$running" = "$container_name" ]; then
  printf 'Prelegal is already running at http://localhost:8000\n'
  exit 0
fi

existing="$(docker ps -aq --filter "name=^/${container_name}$")"
if [ -n "$existing" ]; then
  docker start "$container_name"
  printf 'Prelegal is available at http://localhost:8000\n'
  exit 0
fi

docker build --tag prelegal-local "$project_root"
docker run --detach --name "$container_name" --publish 127.0.0.1:8000:8000 prelegal-local
printf 'Prelegal is available at http://localhost:8000\n'
