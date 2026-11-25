import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import { execSync } from "node:child_process";
import dayjs from "dayjs";

const shortHash = execSync("git rev-parse --short HEAD").toString().trim();
const now = dayjs();

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  define: {
    __GIT_HASH__: JSON.stringify(`${now.format("YYYYMMDD")}_${shortHash}`),
  },
});
