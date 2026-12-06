#!/bin/bash

set -xe

GIT_ROOT=$(git rev-parse --show-toplevel 2>/dev/null)
( cd "$GIT_ROOT/project/website" && pnpm build )

tar -cjf website.tar.gz -C "$GIT_ROOT/project/website/build" .

ssh ec2-user@mindswithwings.com "rm -rf /home/ec2-user/app/build && mkdir -p /home/ec2-user/app/build"
scp website.tar.gz ec2-user@mindswithwings.com:/home/ec2-user/.update/website.tar.gz
scp $GIT_ROOT/project/website/package.json ec2-user@mindswithwings.com:/home/ec2-user/app/build/package.json
( cd "$GIT_ROOT/project/website" && pnpx @pnpm/make-dedicated-lockfile )
scp $GIT_ROOT/project/website/pnpm-lock.yaml ec2-user@mindswithwings.com:/home/ec2-user/app/build/pnpm-lock.yaml
ssh ec2-user@mindswithwings.com "tar -xf /home/ec2-user/.update/website.tar.gz -C /home/ec2-user/app/build"
ssh ec2-user@mindswithwings.com "cd app/build && pnpm approve --all"
ssh ec2-user@mindswithwings.com "cd app/build && pnpm i --dangerously-allow-all-builds"
ssh ec2-user@mindswithwings.com "sudo systemctl restart site"
