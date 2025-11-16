const express = require('express');
const router = express.Router();
const { redis, holdKey } = require('../lib/redis');
const { requireAuth } = require('../middleware/auth');

// POST /api/trips/:tripId/hold
router.post('/:tripId/hold', requireAuth, async (req, res) => {
  const { tripId } = req.params;
  const { seats = [], ttlMs = 120000 } = req.body || {};
  const userId = req.user?.id; 

  if (!Array.isArray(seats) || seats.length === 0) {
    return res.status(400).json({ ok: false, error: 'no_seats' });
  }

  const acquired = [];
  const failed = [];
  const ttl = Math.max(1, Math.min(ttlMs, 5 * 60 * 1000)); // cap 5m
  const expAt = Date.now() + ttl;

  for (const seat of seats) {
    const key = holdKey(tripId, seat);
    const payload = JSON.stringify({ by: userId, expAt });
    const ok = await redis.set(key, payload, { nx: true, px: ttl });
    if (ok === 'OK') acquired.push(seat);
    else failed.push(seat);
  }

  const io = req.app.get('io');
  if (io && acquired.length) {
    io.to(`trip:${tripId}`).emit('seat:held', { seats: acquired, expAt, by: userId });
  }

  res.json({ ok: failed.length === 0, acquired, failed, expAt });
});

// DELETE /api/trips/:tripId/hold
router.delete('/:tripId/hold', requireAuth, async (req, res) => {
  const { tripId } = req.params;
  const { seats = [] } = req.body || {};
  const userId = req.user?.id;

  if (!Array.isArray(seats) || seats.length === 0) {
    return res.status(400).json({ ok: false, error: 'no_seats' });
  }

  const released = [];
  for (const seat of seats) {
    const key = holdKey(tripId, seat);
    const val = await redis.get(key);
    if (!val) continue;
    try {
      const data = typeof val === 'string' ? JSON.parse(val) : val;
      if (data.by === userId) {
        await redis.del(key);
        released.push(seat);
      }
    } catch (_) {}
  }

  const io = req.app.get('io');
  if (io && released.length) {
    io.to(`trip:${tripId}`).emit('seat:released', { seats: released });
  }

  res.json({ ok: true, released });
});

module.exports = router;
