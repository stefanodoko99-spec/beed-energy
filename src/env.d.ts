/// <reference types="astro/client" />

/** Settings read from the environment (Hostinger › Environment variables; .env in development). */
interface ImportMetaEnv {
  readonly BEED_DATA_DIR?: string;
}

declare namespace App {
  interface Locals {
    lang: import('./lib/i18n').Lang;
    user: import('./lib/auth').User | null;
    /** Lekë or euros on this page (lib/currency.ts, set by the middleware). */
    display?: { cur: 'all' | 'eur'; rate: number };
  }
}

declare module '*.sql?raw' {
  const sql: string;
  export default sql;
}
