$GitRoot = (git rev-parse --show-toplevel)

$DbPath = (Join-Path -Path $GitRoot -ChildPath "project\db")

Set-Location $DbPath

ssh ec2-user@mindswithwings.com "sqlite3 api/db.sql `".backup 'backup.db'`""
scp ec2-user@mindswithwings.com:/home/ec2-user/backup.db db.sql
ssh ec2-user@mindswithwings.com "rm backup.db"
pnpm migrations