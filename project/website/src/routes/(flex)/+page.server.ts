import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { SITE_ENV_NAME } from "#lib";

export const load: PageServerLoad = async ({ cookies }) => {
  let id_token = cookies.get(`TAUTHI_${SITE_ENV_NAME}`);
  let auth_token = cookies.get(`TAUTH_${SITE_ENV_NAME}`);

  if (id_token != undefined || auth_token != undefined) {
    throw redirect(307, "/homepage");
  }
};
