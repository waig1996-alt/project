#!/bin/sh
echo "Waiting for runner token..."
for i in $(seq 1 30); do
  if [ -f /var/opt/gitlab/tokens/runner_token.txt ]; then
    TOKEN=$(cat /var/opt/gitlab/tokens/runner_token.txt)
    echo "Token found, registering runner..."
    gitlab-runner register --non-interactive \
      --url http://gitlab:8929 \
      --token "$TOKEN" \
      --executor docker \
      --docker-image alpine:latest \
      --docker-network-mode project_app_network \
      --docker-volumes /var/run/docker.sock:/var/run/docker.sock \
      --description auto-runner 2>&1
    break
  fi
  sleep 5
done
echo "Starting runner..."
exec gitlab-runner run