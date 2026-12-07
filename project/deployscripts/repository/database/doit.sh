#!/bin/bash

set -eu

scp ec2-user@$DOMAIN.com:/home/ec2-user/api/db.sql
