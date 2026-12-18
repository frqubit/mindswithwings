import { ServerAction, ServerScriptBuilder } from '../server';
import { DirectoryDoesNotExist } from './IfCondition';
import { CreateDirectory } from './Filesystem';
import { IfStatement } from './Structure';

export class ExtractTarball extends ServerAction {
  private server_path: string;
  private output_dir: string;

  constructor(serverTarPath: string, outputDir: string) {
    super('extract tarball');

    this.server_path = serverTarPath;
    this.output_dir = outputDir;
  }

  build(builder: ServerScriptBuilder): void {
    builder.add(
      new IfStatement(
        builder,
        new DirectoryDoesNotExist(this.output_dir),
        new CreateDirectory(this.output_dir),
      ),
    );

    builder.add_command([
      'tar',
      '-xf',
      this.server_path,
      '-C',
      this.output_dir,
    ]);
  }
}
