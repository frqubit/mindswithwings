$GitRoot = (git rev-parse --show-toplevel)

$DbPath = (Join-Path -Path $GitRoot -ChildPath "project\db")
$Domain = "api.mindswithwings.com"

Set-Location $DbPath

ssh "ec2-user@$Domain" "sqlite3 api/db.sql `".backup 'backup.db'`""
scp "ec2-user@${Domain}:/home/ec2-user/backup.db" db.sql
ssh "ec2-user@$Domain" "rm backup.db"
pnpm migrations
