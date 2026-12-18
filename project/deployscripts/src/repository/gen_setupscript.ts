import { RepoWorkflow } from '../repoworkflow';
import { DnfInstalls } from '../server/dnf_installs';
import { InstallPnpm } from '../server/install_node_pnpm';
import { SetupHttpd } from '../server/setup_httpd';
import { SetupBackend, SetupWebsite } from '../server/setup_webservers';
import { UncompressTars } from '../server/uncompress_tars';
import { RepoAction } from '../utils/repository';
import { ScpPutCommand } from '../utils/repository/ScpCommand';
import {
  TempPath,
  TempPathToProjectPath,
} from '../utils/repository/service/TempFileService';
import { GenShellScript } from '../utils/repository/ShScript';
import { ServerAction } from '../utils/server';

class Gen_SetupScript extends RepoAction<TempPath> {
  private scriptgen: GenShellScript;

  constructor() {
    super('gen server setup script');

    const serveractions: ServerAction[] = [
      new DnfInstalls(),
      new InstallPnpm(),
      new UncompressTars(),
      new SetupBackend(),
      new SetupWebsite(),
      new SetupHttpd(),
    ];

    this.scriptgen = this.add_step(new GenShellScript(serveractions));
  }

  doit(_workflow: RepoWorkflow): TempPath {
    return this.scriptgen.get_output();
  }
}

export class Send_SetupScript extends RepoAction {
  constructor() {
    super('send setup script');

    const script = this.add_step(new Gen_SetupScript());

    const projectpath = this.add_step(
      new TempPathToProjectPath(script.output_of()),
    );

    this.add_step(
      new ScpPutCommand('backend', projectpath.output_of(), '~/setup.sh'),
    );
  }

  doit(_workflow: RepoWorkflow): void | Promise<void> {}
}
