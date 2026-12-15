declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV?: string;
      PKEY?: string;
    }
  }
}

export {};
