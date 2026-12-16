import site_config_json from './site-config.json';
import { enforce } from './type_utils';

type LoggerName = 'http';

interface SiteEnv {
  backend_domain: string;
  website_domain: string;
  s3_basepath: string;
  https: boolean;
  loggers: Partial<Record<LoggerName, boolean>>;
  ssh?: {
    backend: { username: string };
    website: { username: string };
  };
}

interface SiteConfigJson {
  s3_bucket: string;
  email_domain: string;
  environments: {
    local: SiteEnv;
    e2e: SiteEnv;
    prod: SiteEnv;
    staging: SiteEnv;
  };
}

function get_active_env_name(): keyof SiteConfigJson['environments'] {
  if (process.env.NODE_ENV == 'prod') return 'prod';
  if (process.env.NODE_ENV == 'e2e') return 'e2e';
  if (process.env.NODE_ENV == 'staging') return 'staging';

  return 'local';
}

export const SITE_CONFIG = enforce<SiteConfigJson>(site_config_json);
export const SITE_ENV_NAME = get_active_env_name();

function get_active_env(): SiteEnv {
  return SITE_CONFIG.environments[get_active_env_name()];
}

export const SITE_ENV = get_active_env();

export const WEBSITE_URI = `${SITE_ENV.https ? 'https' : 'http'}://${SITE_ENV.website_domain}`;
export const BACKEND_URI = `${SITE_ENV.https ? 'https' : 'http'}://${SITE_ENV.backend_domain}`;

function get_cookie_domain(): string | undefined {
  const as_url = new URL(BACKEND_URI);

  if (as_url.hostname === 'localhost') {
    return undefined;
  } else {
    return as_url.hostname;
  }
}

export const COOKIE_DOMAIN = get_cookie_domain();
