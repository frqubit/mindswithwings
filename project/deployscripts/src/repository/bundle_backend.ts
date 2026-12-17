import { RepoWorkflow } from '../repoworkflow';
import { RepoAction } from '../utils/repository';
import { LocalCommand } from '../utils/repository/LocalCommand';
import { ScpPutCommand } from '../utils/repository/ScpCommand';
import {
  TempPath,
  TempPathToProjectPath,
} from '../utils/repository/service/TempFileService';
import { CreateTarball } from '../utils/repository/Tarball';

class MakeBundle_Backend extends RepoAction<TempPath> {
  private createTarball: CreateTarball;

  constructor() {
    super('make backend tar bundle');

    this.add_step(
      new LocalCommand('pnpm build', {
        cwd: '/project/backend',
        env: {
          NODE_ENV: 'production',
        },
      }).set_display('build nestjs'),
    );

    this.add_step(
      new LocalCommand('pnpx @pnpm/make-dedicated-lockfile', {
        cwd: '/project/backend',
      }).set_display('make lockfile - backend'),
    );

    this.createTarball = this.add_step(
      new CreateTarball([
        { source: '/project/backend/package.json', tarpath: 'package.json' },
        {
          source: '/project/backend/pnpm-lock.yaml',
          tarpath: 'pnpm-lock.yaml',
        },
        { source: '/project/backend/dist', tarpath: 'dist' },
        { source: '/project/db/db.sql', tarpath: 'db.sql' },
      ]),
    );
  }

  doit(): TempPath {
    return this.createTarball.get_output();
  }
}

export class SendBundle_Backend extends RepoAction {
  constructor() {
    super('send backend bundle to server');

    const backend_bundle = this.add_step(new MakeBundle_Backend());

    const project_path = this.add_step(
      new TempPathToProjectPath(backend_bundle.output_of()),
    );

    this.add_step(
      new ScpPutCommand(
        'backend',
        project_path.output_of(),
        '~/backendbundle.tar',
      ),
    );
  }

  doit(workflow: RepoWorkflow): void {}
}
