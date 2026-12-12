import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly memory = new Map<string, { value: string; expiresAt: number }>();
  private redis: Redis | null = null;
  private redisEnabled = false;

  constructor(config: ConfigService) {
    const url = config.get<string>('REDIS_URL');
    if (!url) return;

    const client = new Redis(url, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });

    client.on('error', (error: Error) => {
      if (this.redisEnabled) {
        this.logger.warn(
          `Redis unavailable, using in-memory cache: ${error.message}`,
        );
      }
      this.disableRedis(client);
    });

    this.redis = client;
    this.redisEnabled = true;

    client.connect().catch((error: Error) => {
      this.disableRedis(client);
      this.logger.warn(
        `Redis unavailable, using in-memory cache: ${error.message}`,
      );
    });
  }

  private disableRedis(client: Redis) {
    if (!this.redisEnabled && this.redis !== client) return;
    this.redisEnabled = false;
    this.redis = null;
    client.removeAllListeners();
    client.disconnect();
  }

  async onModuleDestroy() {
    if (this.redis) {
      this.redis.removeAllListeners();
      await this.redis.quit().catch(() => undefined);
    }
  }

  private useRedis() {
    return this.redisEnabled && this.redis?.status === 'ready';
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.useRedis() && this.redis) {
      try {
        const raw = await this.redis.get(key);
        return raw ? (JSON.parse(raw) as T) : null;
      } catch {
        return this.getFromMemory<T>(key);
      }
    }

    return this.getFromMemory<T>(key);
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const raw = JSON.stringify(value);

    if (this.useRedis() && this.redis) {
      try {
        await this.redis.set(key, raw, 'EX', ttlSeconds);
        return;
      } catch {
        /* fall through to memory */
      }
    }

    this.memory.set(key, {
      value: raw,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async invalidatePrefix(prefix: string): Promise<void> {
    if (this.useRedis() && this.redis) {
      try {
        const keys = await this.redis.keys(`${prefix}*`);
        if (keys.length) await this.redis.del(...keys);
        return;
      } catch {
        /* fall through to memory */
      }
    }

    for (const key of [...this.memory.keys()]) {
      if (key.startsWith(prefix)) this.memory.delete(key);
    }
  }

  private getFromMemory<T>(key: string): T | null {
    const entry = this.memory.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memory.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }
}
