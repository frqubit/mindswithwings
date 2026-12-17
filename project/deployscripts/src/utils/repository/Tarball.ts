import { RepoWorkflow } from '@/src/repoworkflow';
import { OutputOf, RepoAction } from '../repository';
import { TempFileService, TempPath } from './service/TempFileService';
import * as tar from 'tar-stream';
import * as fs from 'node:fs';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { ProjectStructure } from '../project';
import { readdir } from 'node:fs/promises';

interface InputFileEntry {
  source: string | OutputOf<string>;
  tarpath: string;
}

async function add_file_to_pack(
  pack: tar.Pack,
  source: string,
  tarpath: string,
) {
  const repoRoot = await ProjectStructure.get_repository_rootpath();

  const sourcePath = `${repoRoot}${source}`;

  const stats = await fs.promises.stat(sourcePath);

  if (stats.isDirectory()) {
    const entries = await readdir(sourcePath, { withFileTypes: true });

    for (const entry of entries) {
      const name = entry.name;

      const newSource = `${source}/${name}`;
      const newDest = `${tarpath}/${name}`;

      await add_file_to_pack(pack, newSource, newDest);
    }

    // Added the folder
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const entry = pack.entry(
      {
        name: tarpath,
        size: stats.size,
        mode: stats.mode,
        mtime: stats.mtime,
      },
      (err) => (err ? reject(err) : resolve()),
    );

    const readStream = fs.createReadStream(sourcePath);
    readStream.on('error', reject);
    readStream.pipe(entry);
  });
}

export class CreateTarball extends RepoAction<TempPath> {
  private _inputFiles: InputFileEntry[];

  constructor(inputFilesFolders: InputFileEntry[]) {
    super('create tarball');

    this._inputFiles = inputFilesFolders;
  }

  async doit(workflow: RepoWorkflow): Promise<TempPath> {
    const tempPath = workflow
      .service(TempFileService)
      .gen_legalTempFilepath('*.tar');

    const pack = tar.pack();

    const destination = fs.createWriteStream(tempPath.fullpath);
    const pipelinePromise = pipeline(pack, createGzip(), destination);

    for (const { source, tarpath } of this._inputFiles) {
      const sourceVal = source instanceof OutputOf ? source.get() : source;

      await add_file_to_pack(pack, sourceVal, tarpath);
    }

    pack.finalize();
    await pipelinePromise;

    return tempPath;
  }
}
