// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    interface PageState {
      msgcode?: string;
    }
    // interface Platform {}
  }
  const __GIT_HASH__: string;
  const __SITE_ENV__: string;
}

export {};
