import { RepoService } from '../../repository';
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
