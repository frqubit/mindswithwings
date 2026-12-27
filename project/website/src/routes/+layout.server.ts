import { SITE_ENV_NAME } from "#lib";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ cookies }) => {
  let id_token = cookies.get(`TAUTHI_${SITE_ENV_NAME}`);
  let auth_token = cookies.get(`TAUTH_${SITE_ENV_NAME}`);

  return {
    signed_in: id_token != undefined || auth_token != undefined,
  };
};
