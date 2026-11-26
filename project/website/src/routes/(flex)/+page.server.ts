import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ cookies }) => {
  let id_token = cookies.get("TAUTHI");
  let auth_token = cookies.get("TAUTH");

  if (id_token != undefined || auth_token != undefined) {
    throw redirect(307, "/homepage");
  }
};
