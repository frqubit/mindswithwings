#!/bin/bash

set -eu

export DATEPREFIX=$(date +%Y%m%d)

sqlite3 /home/ec2-user/api/db.sql ".backup '/home/ec2-user/backup.db'"
aws s3 cp /home/ec2-user/backup.db "s3://lessonresources-6a27ce93/backups/sql/${DATEPREFIX}.db"
rm /home/ec2-user/backup.db
