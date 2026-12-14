import { RepoAction } from '../repository';
import { NodeSSH } from 'node-ssh';
import { SITE_ENV } from '../config';

type DomainChoice = 'backend' | 'website';

export class SshCommand extends RepoAction {
  private _dest: DomainChoice;
  private _command: string;

  constructor(dest: DomainChoice, command: string) {
    super('ssh command');

    this._dest = dest;
    this._command = command;
  }

  async doit(): Promise<void> {
    if (!SITE_ENV.ssh) {
      throw new Error('SSH not configured for environment');
    }

    if (!process.env.PKEY) {
      throw new Error('PKEY env variable not set, make sure to set it');
    }

    const ssh = await new NodeSSH().connect({
      host:
        this._dest === 'backend'
          ? SITE_ENV.backend_domain
          : SITE_ENV.website_domain,
      username:
        this._dest === 'backend'
          ? SITE_ENV.ssh.backend.username
          : SITE_ENV.ssh.website.username,
      privateKeyPath: process.env.PKEY,
    });

    await ssh.execCommand(this._command, { cwd: '~' });

    ssh.dispose();
  }
}
