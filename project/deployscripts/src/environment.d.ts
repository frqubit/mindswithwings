declare global {
  namespace NodeJS {
    interface ProcessEnv {
      PKEY?: string;
    }
  }
}

export {};
