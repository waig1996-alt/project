#!/bin/bash
echo "GitLab init: waiting for Rails..."
while ! gitlab-rails runner "puts 'ready'" 2>/dev/null; do sleep 15; done
echo "Rails ready. Creating users and runner..."
OUT=$(gitlab-rails runner /tmp/gitlab_pwd.rb 2>/dev/null)
mkdir -p /var/opt/gitlab/tokens
echo "$OUT" | grep -oP 'ADMIN_TOKEN=\K.*' > /var/opt/gitlab/tokens/admin_token.txt
echo "$OUT" | grep -oP 'RUNNER_TOKEN=\K.*' > /var/opt/gitlab/tokens/runner_token.txt
chmod 644 /var/opt/gitlab/tokens/*.txt
echo "Tokens saved. Admin: $(head -c 10 /var/opt/gitlab/tokens/admin_token.txt)... Runner: $(head -c 10 /var/opt/gitlab/tokens/runner_token.txt)..."
while true; do sleep 3600; done