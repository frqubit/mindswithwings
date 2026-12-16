import adapter from "@sveltejs/adapter-node";
import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import { execSync } from "node:child_process";
import dayjs from "dayjs";

const shortHash = execSync("git rev-parse --short HEAD").toString().trim();
const now = dayjs();

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: { experimental: { async: true } },
      // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
      // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
      // See https://svelte.dev/docs/kit/adapters for more information about adapters.
      adapter: adapter(),
      experimental: { remoteFunctions: true },
    }),
  ],
  define: {
    __GIT_HASH__: JSON.stringify(`${now.format("YYYYMMDD")}_${shortHash}`),
    __SITE_ENV__: JSON.stringify(
      process.env.SITE_ENV === "staging" ? "staging" : "prod",
    ),
  },
});
