import { RepoAction } from '../utils/repository';
import { LocalCommand } from '../utils/repository/LocalCommand';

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
  }

  doit(): void | Promise<void> {}
}
