import { MakeBundle_Backend } from './repository/makebundle_backend';
import { ReloadDb } from './repository/reload_db';
import { RepoWorkflow } from './repoworkflow';
import {
  setup_TempFileService,
  TempFileService,
} from './utils/repository/service/TempFileService';

async function execute_repository() {
  const workflow = new RepoWorkflow('deploy - repository').register(
    TempFileService,
    await setup_TempFileService(),
  );

  workflow.add_step(new ReloadDb());
  workflow.add_step(new MakeBundle_Backend());

  await workflow.doit();
}

execute_repository();
