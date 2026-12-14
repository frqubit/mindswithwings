import { exec } from 'child_process';
import { ReloadDb } from './repository/reload_db';

async function execute_repository() {
  const reload_db = new ReloadDb();

  await reload_db.doit_all();
}

execute_repository();
