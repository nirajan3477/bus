const { Redis } = require('@upstash/redis');

let redis = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
} else {
  console.warn('UPSTASH_REDIS_REST_URL / TOKEN missing (holds disabled).');
}

const holdKey = (tripId, seat) => `seat:hold:${tripId}:${seat}`;

module.exports = { redis, holdKey };
