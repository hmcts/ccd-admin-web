import { createHash, randomBytes } from "node:crypto";
import config from "config";
import type { Request, Response } from "express";
import Redis from "ioredis";

export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const STATE_FORMAT = /^[a-f0-9]{64}$/;
const REDIS_PASSWORD_CONFIG_PATH = "secrets.ccd.activity-redis-password";
let redis: Redis | undefined;

function getRedis(): Redis {
  if (!redis) {
    const host = config.get<string>("redis.host");
    redis = new Redis({
      host,
      port: config.get<number>("redis.port"),
      password: config.has(REDIS_PASSWORD_CONFIG_PATH) ? config.get<string>(REDIS_PASSWORD_CONFIG_PATH) : undefined,
      tls: config.get<boolean>("redis.ssl") ? { servername: host } : undefined,
      lazyConnect: true,
      connectTimeout: 2000,
      commandTimeout: 3000,
      maxRetriesPerRequest: 0,
      autoResendUnfulfilledCommands: false,
    });
  }
  return redis;
}

function transactionCookie(state: string) {
  const secure = String(config.get("security.secure_auth_cookie_enabled")) === "true";
  return {
    name: `${secure ? "__Host-" : ""}oauth-state-${state}`,
    options: { httpOnly: true, path: "/", sameSite: "lax" as const, secure },
  };
}

function transactionKey(state: string, binding: string): string {
  const digest = createHash("sha256").update(state).update(binding).digest("hex");
  return `ccd-admin-web:oauth-state:${digest}`;
}

export async function setOAuthState(res: Response): Promise<string> {
  const state = randomBytes(32).toString("hex");
  const binding = randomBytes(32).toString("hex");
  await getRedis().set(transactionKey(state, binding), "1", "PX", OAUTH_STATE_TTL_MS);

  // Each login has its own browser binding, including concurrent first visits.
  const { name, options } = transactionCookie(state);
  res.cookie(name, binding, { ...options, maxAge: OAUTH_STATE_TTL_MS });
  return state;
}

export async function consumeOAuthState(req: Request, res: Response, state: unknown): Promise<boolean> {
  if (typeof state !== "string" || !STATE_FORMAT.test(state)) {
    return false;
  }

  const { name, options } = transactionCookie(state);
  const binding: unknown = req.cookies?.[name];
  if (typeof binding !== "string" || !STATE_FORMAT.test(binding)) {
    return false;
  }

  // The key includes the binding, so DEL consumes the matching transaction atomically.
  const deleted = await getRedis().del(transactionKey(state, binding));
  res.clearCookie(name, options);
  return deleted === 1;
}
