#!/bin/bash

set -eu

GIT_ROOT=$(git rev-parse --show-toplevel 2>/dev/null)
DOMAIN=$(cat $GIT_ROOT/site-config.json | jq -r .environments.prod.backend_domain)

cd "$GIT_ROOT/project/db"

ssh ec2-user@$DOMAIN "sqlite3 api/db.sql \".backup 'backup.db'\""
scp ec2-user@$DOMAIN:/home/ec2-user/backup.db db.sql
ssh ec2-user@$DOMAIN "rm backup.db"
pnpm migrations
