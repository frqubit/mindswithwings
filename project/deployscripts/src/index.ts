import { SendBundle_Backend } from './repository/bundle_backend';
import { SendBundle_HttpServer } from './repository/bundle_httpserver';
import { SendBundle_Website } from './repository/bundle_website';
import { Send_SetupScript } from './repository/gen_setupscript';
import { ReloadDb } from './repository/reload_db';
import { RepoWorkflow } from './repoworkflow';
import { SITE_ENV } from './utils/config';
import {
  setup_TempFileService,
  TempFileService,
} from './utils/repository/service/TempFileService';

async function execute_repository() {
  const workflow = new RepoWorkflow('deploy - repository').register(
    TempFileService,
    await setup_TempFileService(),
  );

  // workflow.add_step(new ReloadDb());
  workflow.add_step(new SendBundle_Backend());
  workflow.add_step(new SendBundle_Website());
  workflow.add_step(new SendBundle_HttpServer());
  workflow.add_step(new Send_SetupScript());

  await workflow.doit();
}

execute_repository();
