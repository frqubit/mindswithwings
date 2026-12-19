import { RepoWorkflow } from '../repoworkflow';
import { SITE_ENV_NAME } from '../utils/config';
import { RepoAction } from '../utils/repository';
import { LocalCommand } from '../utils/repository/LocalCommand';
import { ScpPutCommand } from '../utils/repository/ScpCommand';
import {
  TempPath,
  TempPathToProjectPath,
} from '../utils/repository/service/TempFileService';
import { CreateTarball } from '../utils/repository/Tarball';

class MakeBundle_Website extends RepoAction<TempPath> {
  private tar_bundle: CreateTarball;

  constructor() {
    super('make website tar bundle');

    this.add_step(
      new LocalCommand('pnpm build', {
        cwd: '/project/website',
        env: {
          SITE_ENV: SITE_ENV_NAME,
        },
      }),
    );

    this.add_step(
      new LocalCommand('pnpx @pnpm/make-dedicated-lockfile', {
        cwd: '/project/backend',
      }).set_display('make lockfile - website'),
    );

    this.tar_bundle = this.add_step(
      new CreateTarball([
        { source: '/project/website/build', tarpath: 'build' },
        { source: '/project/website/package.json', tarpath: 'package.json' },
        {
          source: '/project/website/pnpm-lock.yaml',
          tarpath: 'pnpm-lock.yaml',
        },
      ]),
    );
  }

  doit(_workflow: RepoWorkflow): TempPath {
    return this.tar_bundle.get_output();
  }
}

export class SendBundle_Website extends RepoAction {
  constructor() {
    super('send website bundle to server');

    const website_bundle = this.add_step(new MakeBundle_Website());

    const project_path = this.add_step(
      new TempPathToProjectPath(website_bundle.output_of()),
    );

    this.add_step(
      new ScpPutCommand(
        'website',
        project_path.output_of(),
        '~/websitebundle.tar',
      ),
    );
  }

  doit(_workflow: RepoWorkflow): void | Promise<void> {}
}
