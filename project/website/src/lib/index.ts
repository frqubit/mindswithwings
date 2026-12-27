import site_config_json from "./site-config.json";
import { dev } from "$app/env";
import { enforce } from "./backend/utils/type_utils";

type LoggerName = "http";

interface SiteEnv {
  backend_domain: string;
  website_domain: string;
  https: boolean;
  loggers: Partial<Record<LoggerName, boolean>>;
}

interface SiteConfigJson {
  environments: {
    local: SiteEnv;
    e2e: SiteEnv;
    prod: SiteEnv;
    staging: SiteEnv;
  };
}

//////////////////////////////
// ENV file loading
//////////////////////////////
function get_active_env_name(): keyof SiteConfigJson["environments"] {
  if (__SITE_ENV__ === "staging") return "staging";
  if (!dev) return "prod";
  // if (process.env.NODE_ENV == "e2e") return "e2e";

  return "local";
}

export const SITE_CONFIG = enforce<SiteConfigJson>(site_config_json);
export const SITE_ENV_NAME = get_active_env_name();

function get_active_env(): SiteEnv {
  return SITE_CONFIG.environments[get_active_env_name()];
}

export const SITE_ENV = get_active_env();

//////////////////////////////
// End ENV file loading
//////////////////////////////

export const WEBSITE_URI = `${SITE_ENV.https ? "https" : "http"}://${SITE_ENV.website_domain}`;
export const BACKEND_DOMAIN = `${SITE_ENV.https ? "https" : "http"}://${SITE_ENV.backend_domain}`;

export const send_cookie_fetch: typeof fetch = (url, settings) => {
  return fetch(url, {
    ...settings,
    credentials: "include",
  });
};

export function getDateStringOffset() {
  const pad = (n: number) => n.toString().padStart(2, "0");

  // Get timezone offset in minutes and convert to +/-HH:mm
  const tzo = -new Date().getTimezoneOffset();
  const dif = tzo >= 0 ? "+" : "-";
  const offset = `${dif}${pad(Math.floor(Math.abs(tzo) / 60))}:${pad(Math.abs(tzo) % 60)}`;

  return offset;
}

export function toLocalISOString(date: Date) {
  const pad = (n: number) => n.toString().padStart(2, "0");
  const offset = getDateStringOffset();

  return (
    date.getFullYear() +
    "-" +
    pad(date.getMonth() + 1) +
    "-" +
    pad(date.getDate()) +
    "T" +
    pad(date.getHours()) +
    ":" +
    pad(date.getMinutes()) +
    ":" +
    pad(date.getSeconds()) +
    offset
  );
}

export const MS_PER_MINUTE = 1000 * 60;
export const MS_PER_HOUR = MS_PER_MINUTE * 60;
export const MS_PER_DAY = MS_PER_HOUR * 24;
export const MS_PER_WEEK = MS_PER_DAY * 7;
