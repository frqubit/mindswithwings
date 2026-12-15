import { RepoAction } from '../utils/repository';
import { LocalCommand } from '../utils/repository/LocalCommand';
import { CreateTarball } from '../utils/repository/Tarball';

export class MakeBundle_Backend extends RepoAction {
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
      }),
    );

    this.add_step(
      new CreateTarball([
        { source: '/project/backend/package.json', tarpath: 'package.json' },
        {
          source: '/project/backend/pnpm-lock.yaml',
          tarpath: 'pnpm-lock.yaml',
        },
        { source: '/project/backend/dist', tarpath: 'dist' },
      ]),
    );
  }

  doit(): void | Promise<void> {}
}
