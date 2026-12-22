import Redis from "ioredis";
import sinon from "sinon";

if (!process.env.REDIS_HOST) {
  const sandbox = sinon.createSandbox();

  beforeEach(() => {
    const entries = new Map<string, number>();
    sandbox.stub(Redis.prototype, "set").callsFake(async (...args: unknown[]) => {
      const [key, value, expiry, ttl] = args;
      if (typeof key !== "string" || typeof value !== "string" || expiry !== "PX" || typeof ttl !== "number") {
        throw new Error("Expected a Redis SET command with a millisecond expiry");
      }
      entries.set(key, Date.now() + ttl);
      return "OK" as const;
    });

    sandbox.stub(Redis.prototype, "del").callsFake(async (key) => {
      const expiresAt = entries.get(String(key));
      entries.delete(String(key));
      return expiresAt !== undefined && expiresAt > Date.now() ? 1 : 0;
    });
  });

  afterEach(() => sandbox.restore());
}
