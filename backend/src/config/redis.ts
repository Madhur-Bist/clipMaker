import { Redis } from 'ioredis';
import { env } from './env';

export const redis = new Redis(env.REDIS_URI, {
  maxRetriesPerRequest: null,
});

export const connection = {
  host: new URL(env.REDIS_URI).hostname,
  port: Number(new URL(env.REDIS_URI).port) || 6379,
  maxRetriesPerRequest: null,
};

export async function connectRedis(): Promise<void> {
  try {
    await redis.ping();
    console.log('Redis connected');
  } catch (error) {
    console.error('Redis connection error:', error);
    process.exit(1);
  }
}
