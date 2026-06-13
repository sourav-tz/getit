const Redis = require('ioredis');

let redis;

const connectRedis = () => {
  redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    lazyConnect: true,
    retryStrategy: (times) => Math.min(times * 50, 2000),
  });

  redis.on('connect', () => console.log('Redis connected'));
  redis.on('error', (err) => console.warn('Redis error (non-fatal):', err.message));

  return redis;
};

const getRedis = () => redis;

module.exports = { connectRedis, getRedis };
