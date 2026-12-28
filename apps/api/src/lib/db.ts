import postgres from "postgres";
export type Env = {
  MAIL?: SendEmail;
  MAIL_FROM?: string;
  TURNSTILE_SECRET: string;
  AUTH_LIMIT: RateLimit;
  PUBLIC_LIMIT: RateLimit;
  BACKUPS: R2Bucket;
  BACKUP_KEY: string;
  DRAFT_SECRET: string;
  DB: Hyperdrive;
  FILES: R2Bucket;
  APP_ENV: string;
  WEB_ORIGIN: string;
  CLOUD_SIGNAL_TOKEN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  // Origin callback Google bila web mem-proxy API same-origin (staging
  // pages.dev): callback harus kembali ke origin web agar cookie sesi/state
  // ikut. Kosong = origin request API (produksi api-pos).
  GOOGLE_REDIRECT_ORIGIN?: string;
};
export type Tx = postgres.TransactionSql;
export function connect(env: Env) {
  return postgres(env.DB.connectionString, {
    max: 1,
    prepare: false,
    fetch_types: false,
    connect_timeout: 5,
    transform: { undefined: null },
    types: {
      integer: {
        to: 20,
        from: [20, 1700],
        serialize: String,
        parse: (s: string) => {
          const n = Number(s);
          if (!Number.isSafeInteger(n)) throw Error("integer overflow");
          return n;
        },
      },
    },
  });
}
export async function transaction<T>(env: Env, fn: (sql: Tx) => Promise<T>) {
  const db = connect(env);
  try {
    return await db.begin(async (sql) => {
      await sql`set local timezone='UTC'`;
      return fn(sql as Tx);
    });
  } finally {
    await db.end();
  }
}
