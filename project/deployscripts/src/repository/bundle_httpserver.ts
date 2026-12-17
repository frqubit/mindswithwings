import { RepoWorkflow } from '../repoworkflow';
import { SITE_ENV } from '../utils/config';
import { RepoAction } from '../utils/repository';
import { WriteFile } from '../utils/repository/FileIo';
import { StrReplace } from '../utils/repository/Primitives';
import { ScpPutCommand } from '../utils/repository/ScpCommand';
import {
  TempPath,
  TempPathToProjectPath,
} from '../utils/repository/service/TempFileService';
import { CreateTarball } from '../utils/repository/Tarball';

const api_conf = `
<VirtualHost *:80>
    ServerName %%DOMAIN%%

    RewriteEngine On
    RewriteRule ^ https://%%DOMAIN%%%{REQUEST_URI}%{QUERY_STRING} [END,NE,R=permanent]
</VirtualHost>
`;

const site_conf = `
<VirtualHost *:80>
    ServerName %%DOMAIN%%

    RewriteEngine On
    RewriteRule ^ https://%%DOMAIN%%%{REQUEST_URI}%{QUERY_STRING} [END,NE,R=permanent]
</VirtualHost>
`;

const api_ssl_conf = `
<IfModule mod_ssl.c>
<VirtualHost *:443>
    ServerName %%DOMAIN%%

    ErrorLog /var/log/httpd/%%DOMAIN%%-error.log
    CustomLog /var/log/httpd/%%DOMAIN%%-access.log combined

    RewriteEngine On

    ProxyPreserveHost On
    ProxyErrorOverride Off

    ProxyPass / http://localhost:3000/
    ProxyPassReverse / http://localhost:3000/

    SSLCertificateFile /etc/letsencrypt/live/%%DOMAIN%%/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/%%DOMAIN%%/privkey.pem
</VirtualHost>
</IfModule>
`;

const site_ssl_conf = `
<IfModule mod_ssl.c>
<VirtualHost *:443>
    ServerName %%DOMAIN%%

    ErrorLog /var/log/httpd/%%DOMAIN%%-error.log
    CustomLog /var/log/httpd/%%DOMAIN%%-access.log combined

    RewriteEngine On

    ProxyPreserveHost On
    ProxyErrorOverride Off

    ProxyPass / http://localhost:5173/
    ProxyPassReverse / http://localhost:5173/

    SSLCertificateFile /etc/letsencrypt/live/%%DOMAIN%%/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/%%DOMAIN%%/privkey.pem
</VirtualHost>
</IfModule>
`;

class MakeBundle_HttpServer extends RepoAction<TempPath> {
  private tar_bundle: CreateTarball;

  constructor() {
    super('make httpserver tar bundle');

    const api_conf_contents = this.add_step(
      new StrReplace(api_conf, '%%DOMAIN%%', SITE_ENV.backend_domain),
    );

    const api_conf_file = this.add_step(
      new WriteFile('*.conf', api_conf_contents.output_of()),
    );

    const api_conf_path = this.add_step(
      new TempPathToProjectPath(api_conf_file.output_of()),
    );

    const api_ssl_conf_contents = this.add_step(
      new StrReplace(api_ssl_conf, '%%DOMAIN%%', SITE_ENV.backend_domain),
    );

    const api_ssl_conf_file = this.add_step(
      new WriteFile('*.conf', api_ssl_conf_contents.output_of()),
    );

    const api_ssl_conf_path = this.add_step(
      new TempPathToProjectPath(api_ssl_conf_file.output_of()),
    );

    const site_conf_contents = this.add_step(
      new StrReplace(site_conf, '%%DOMAIN%%', SITE_ENV.website_domain),
    );

    const site_conf_file = this.add_step(
      new WriteFile('*.conf', site_conf_contents.output_of()),
    );

    const site_conf_path = this.add_step(
      new TempPathToProjectPath(site_conf_file.output_of()),
    );

    const site_ssl_conf_contents = this.add_step(
      new StrReplace(site_ssl_conf, '%%DOMAIN%%', SITE_ENV.website_domain),
    );

    const site_ssl_conf_file = this.add_step(
      new WriteFile('*.conf', site_ssl_conf_contents.output_of()),
    );

    const site_ssl_conf_path = this.add_step(
      new TempPathToProjectPath(site_ssl_conf_file.output_of()),
    );

    this.tar_bundle = this.add_step(
      new CreateTarball([
        { source: api_conf_path.output_of(), tarpath: 'api.conf' },
        { source: api_ssl_conf_path.output_of(), tarpath: 'api-ssl.conf' },
        { source: site_conf_path.output_of(), tarpath: 'site.conf' },
        { source: site_ssl_conf_path.output_of(), tarpath: 'site-ssl.conf' },
        { source: '/deploy/httpd/httpd.conf', tarpath: 'httpd.conf' },
        { source: '/deploy/api.service', tarpath: 'api.service' },
        { source: '/deploy/site.service', tarpath: 'site.service' },
        { source: '/deploy/scripts/backup-sql.sh', tarpath: 'backup-sql.sh' },
      ]),
    );
  }

  doit(_workflow: RepoWorkflow): TempPath {
    return this.tar_bundle.get_output();
  }
}

export class SendBundle_HttpServer extends RepoAction {
  constructor() {
    super('send httpserver bundle to server');

    const website_bundle = this.add_step(new MakeBundle_HttpServer());

    const project_path = this.add_step(
      new TempPathToProjectPath(website_bundle.output_of()),
    );

    this.add_step(
      new ScpPutCommand(
        'backend',
        project_path.output_of(),
        '~/httpserverbundle.tar',
      ),
    );
  }

  doit(_workflow: RepoWorkflow): void | Promise<void> {}
}
