import { OutputOf, RepoAction } from '../repository';
import { NodeSSH } from 'node-ssh';
import { SITE_ENV } from '../config';
import { ProjectStructure } from '../project';

type DomainChoice = 'backend' | 'website';

export class ScpPutCommand extends RepoAction {
  private _dest: DomainChoice;
  // Starts with a slash, eg. /pnpm-workspace.yaml
  private _localSubpath: string | OutputOf<string>;
  private _remotePath: string;

  constructor(
    dest: DomainChoice,
    localSubpath: string | OutputOf<string>,
    remotePath: string,
  ) {
    super('scp command - put');

    this._dest = dest;
    this._localSubpath = localSubpath;
    this._remotePath = remotePath;
  }

  async doit(): Promise<void> {
    if (!SITE_ENV.ssh) {
      throw new Error('SSH not configured for environment');
    }

    if (!process.env.PKEY) {
      throw new Error('PKEY env variable not set, make sure to set it');
    }

    const username =
      this._dest === 'backend'
        ? SITE_ENV.ssh.backend.username
        : SITE_ENV.ssh.website.username;

    const ssh = await new NodeSSH().connect({
      host:
        this._dest === 'backend'
          ? SITE_ENV.backend_domain
          : SITE_ENV.website_domain,
      username,
      privateKeyPath: process.env.PKEY,
    });

    const localSubpath =
      this._localSubpath instanceof OutputOf
        ? this._localSubpath.get()
        : this._localSubpath;

    const proj_rootpath = await ProjectStructure.get_repository_rootpath();
    await ssh.putFile(
      `${proj_rootpath}${localSubpath}`,
      this._remotePath.replace('~', `/home/${username}`),
    );

    ssh.dispose();
  }
}

export class ScpGetCommand extends RepoAction {
  private _dest: DomainChoice;
  // Starts with a slash, eg. /pnpm-workspace.yaml
  private _localSubpath: string;
  private _remotePath: string;

  constructor(dest: DomainChoice, remotePath: string, localSubpath: string) {
    super('scp command - get');

    this._dest = dest;
    this._localSubpath = localSubpath;
    this._remotePath = remotePath;
  }

  async doit(): Promise<void> {
    if (!SITE_ENV.ssh) {
      throw new Error('SSH not configured for environment');
    }

    if (!process.env.PKEY) {
      throw new Error('PKEY env variable not set, make sure to set it');
    }

    const username =
      this._dest === 'backend'
        ? SITE_ENV.ssh.backend.username
        : SITE_ENV.ssh.website.username;

    const ssh = await new NodeSSH().connect({
      host:
        this._dest === 'backend'
          ? SITE_ENV.backend_domain
          : SITE_ENV.website_domain,
      username,
      privateKeyPath: process.env.PKEY,
    });

    const proj_rootpath = await ProjectStructure.get_repository_rootpath();

    await ssh.getFile(
      `${proj_rootpath}${this._localSubpath}`,
      this._remotePath.replace('~', `/home/${username}`),
    );

    ssh.dispose();
  }
}
