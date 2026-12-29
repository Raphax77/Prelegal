#!/usr/bin/env bash
set -euo pipefail

container_name="prelegal-app"
running="$(docker ps --filter "name=^/${container_name}$" --filter "status=running" --format '{{.Names}}')"
if [ -z "$running" ]; then
  printf 'Prelegal is not running.\n'
  exit 0
fi

docker stop "$container_name"
