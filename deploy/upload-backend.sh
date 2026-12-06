#!/bin/bash

set -xe

GIT_ROOT=$(git rev-parse --show-toplevel 2>/dev/null)
( cd "$GIT_ROOT/project/backend" && NODE_ENV=production pnpm build )

tar -cjf backend.tar.gz -C "$GIT_ROOT/project/backend/dist" .

ssh ec2-user@mindswithwings.com "rm -rf /home/ec2-user/api/dist"
scp backend.tar.gz ec2-user@mindswithwings.com:/home/ec2-user/.update/backend.tar.gz
scp $GIT_ROOT/project/backend/package.json ec2-user@mindswithwings.com:/home/ec2-user/api/package.json
( cd "$GIT_ROOT/project/backend" && pnpx @pnpm/make-dedicated-lockfile )
scp $GIT_ROOT/project/backend/pnpm-lock.yaml ec2-user@mindswithwings.com:/home/ec2-user/api/pnpm-lock.yaml
scp $GIT_ROOT/project/backend/.env.cognito-prod ec2-user@mindswithwings.com:/home/ec2-user/api/.env.cognito
ssh ec2-user@mindswithwings.com "mkdir /home/ec2-user/api/dist && tar -xf /home/ec2-user/.update/backend.tar.gz -C /home/ec2-user/api/dist"
ssh ec2-user@mindswithwings.com "cd api && pnpm i --dangerously-allow-all-builds"
ssh ec2-user@mindswithwings.com "sudo systemctl restart api"
