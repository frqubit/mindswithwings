import { SITE_ENV } from '../utils/config';
import { ServerAction, ServerScriptBuilder } from '../utils/server';
import { MovePath } from '../utils/server/Filesystem';

class CertbotRequest extends ServerAction {
  private domain: string;

  constructor(domain: string) {
    super('request certbot certificate');

    this.domain = domain;
  }

  build(builder: ServerScriptBuilder): void {
    builder.add_command(
      [
        'certbot',
        'certonly',
        '--apache',
        '--non-interactive',
        '--agree-tos',
        '--email',
        'carlosdcamachoed@gmail.com',
        '-d',
        this.domain,
      ],
      { sudo: true },
    );
  }
}

export class SetupHttpd extends ServerAction {
  constructor() {
    super('setup httpd assets');

    this.add_step(
      new MovePath(
        '/home/ec2-user/httpserver/httpd.conf',
        '/etc/httpd/conf/httpd.conf',
        { sudo: true },
      ),
    );

    this.add_step(
      new MovePath(
        '/home/ec2-user/httpserver/api.conf',
        '/etc/httpd/conf.d/api.conf',
        { sudo: true },
      ),
    );

    this.add_step(
      new MovePath(
        '/home/ec2-user/httpserver/site.conf',
        '/etc/httpd/conf.d/site.conf',
        { sudo: true },
      ),
    );

    this.add_step(new CertbotRequest(SITE_ENV.backend_domain));
    this.add_step(new CertbotRequest(SITE_ENV.website_domain));

    this.add_step(
      new MovePath(
        '/home/ec2-user/httpserver/api-ssl.conf',
        '/etc/httpd/conf.d/api-ssl.conf',
        { sudo: true },
      ),
    );

    this.add_step(
      new MovePath(
        '/home/ec2-user/httpserver/site-ssl.conf',
        '/etc/httpd/conf.d/site-ssl.conf',
        { sudo: true },
      ),
    );
  }

  build(builder: ServerScriptBuilder): void {
    builder.add_command(['systemctl', 'enable', 'httpd'], { sudo: true });
    builder.add_command(['systemctl', 'restart', 'httpd'], { sudo: true });
    builder.add_command(['systemctl', 'start', 'httpd'], { sudo: true });
  }
}
