import { OutputOf, RepoAction, RepoService } from '../../repository';
import { ProjectStructure } from '../../project';
import { mkdir, rm } from 'fs/promises';
import { RepoWorkflow } from '@/src/repoworkflow';

export class TempPath {
  private _value: string;

  constructor(value: string) {
    this._value = value;
  }

  public get value() {
    return this._value;
  }

  public get fullpath() {
    return this._value;
  }
}

const LEGAL_TEMPFILEPATH_REGEX = /^[a-z0-9]*\*[a-z0-9]*\.[a-z0-9.]+$/;

export class TempFileService extends RepoService {
  static override serviceName: string = 'TempFileService';

  private _tempRoot: string;
  private _number: number = 0;

  constructor(tempRoot: string) {
    super();

    this._tempRoot = tempRoot;
  }

  gen_legalTempFilepath(pattern: string): TempPath {
    if (!LEGAL_TEMPFILEPATH_REGEX.test(pattern)) {
      throw new Error('Not a legal tempfile pattern');
    }

    const path = pattern.replace('*', '' + this._number);
    this._number++;

    return new TempPath(`${this._tempRoot}/${path}`);
  }

  async teardown(): Promise<void> {
    try {
      await rm(this._tempRoot, { recursive: true });
    } catch (e) {
      console.warn('Failed to remove .temp on teardown: ' + e);
    }
  }
}

export async function setup_TempFileService(): Promise<TempFileService> {
  const projectRoot = await ProjectStructure.get_repository_rootpath();
  const tempRoot = `${projectRoot}/project/deployscripts/.temp`;

  await mkdir(tempRoot);

  return new TempFileService(tempRoot);
}

export class TempPathToProjectPath extends RepoAction<string> {
  private _tempPathInput: OutputOf<TempPath>;

  constructor(input: OutputOf<TempPath>) {
    super('convert temp path to project path');

    this._tempPathInput = input;
  }

  async doit(workflow: RepoWorkflow): Promise<string> {
    const temp_path = this._tempPathInput.get();
    const project_root = await ProjectStructure.get_repository_rootpath();

    if (temp_path.fullpath.startsWith(project_root)) {
      return temp_path.fullpath.slice(project_root.length);
    }

    throw new Error('Temp path is not in project root?');
  }
}
