const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');

const { sequelize, Trip, Seat, Order, OrderItem } = require('../models');
const { redis, holdKey } = require('../lib/redis');
const { requireAuth } = require('../middleware/auth');

router.post('/trips/:tripId/checkout', requireAuth, async (req, res) => {
  const { tripId } = req.params;
  const seats = Array.isArray(req.body.seats) ? req.body.seats : [];
  const { buyer_email, buyer_name } = req.body;
  const userId = req.user.id;

  if (!seats.length) return res.status(400).json({ ok: false, error: 'no_seats' });
  if (!buyer_email) return res.status(400).json({ ok: false, error: 'buyer_email_required' });

  try {
    const trip = await Trip.findByPk(tripId);
    if (!trip) return res.status(404).json({ ok: false, error: 'trip_not_found' });

    const now = Date.now();
    if (now < new Date(trip.sale_starts_at).getTime()) return res.status(400).json({ ok: false, error: 'sale_not_started' });
    if (now > new Date(trip.sale_ends_at).getTime()) return res.status(400).json({ ok: false, error: 'sale_ended' });

  
    const vals = await redis.mget(seats.map(s => holdKey(tripId, s)));
    for (let i = 0; i < seats.length; i++) {
      const raw = vals[i];
      if (!raw) return res.status(409).json({ ok: false, error: 'hold_missing', seat: seats[i] });
      let data;
      try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return res.status(409).json({ ok: false, error: 'hold_corrupt', seat: seats[i] }); }
      if (data.by !== userId) return res.status(409).json({ ok: false, error: 'hold_owned_by_other', seat: seats[i] });
      if (data.expAt && data.expAt < now) return res.status(409).json({ ok: false, error: 'hold_expired', seat: seats[i] });
    }

    const order = await sequelize.transaction(async (t) => {
      const seatRows = await Seat.findAll({
        where: { trip_id: tripId, seat_number: { [Op.in]: seats } },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (seatRows.length !== seats.length) {
        const foundSet = new Set(seatRows.map(s => s.seat_number));
        const missing = seats.find(s => !foundSet.has(s));
        throw new Error(`invalid_seat:${missing}`);
      }

      const soldCheck = await OrderItem.findAll({
        where: { seat_id: { [Op.in]: seatRows.map(s => s.id) } },
        transaction: t,
        lock: t.LOCK.SHARE,
      });
      if (soldCheck.length) {
        const soldIds = new Set(soldCheck.map(oi => oi.seat_id));
        const firstSold = seatRows.find(s => soldIds.has(s.id));
        throw new Error(`seat_already_sold:${firstSold?.seat_number || 'unknown'}`);
      }

      const total = seatRows.reduce((sum, s) => sum + s.price, 0);
      const ord = await Order.create({
        trip_id: tripId,
        buyer_email,
        buyer_name: buyer_name || null,
        total_amount: total,
      }, { transaction: t });

      await OrderItem.bulkCreate(
        seatRows.map(s => ({ order_id: ord.id, seat_id: s.id, price_paid: s.price })),
        { transaction: t }
      );
      return ord;
    });

    await Promise.all(seats.map(s => redis.del(holdKey(tripId, s))));

    // Broadcast
    const io = req.app.get('io');
    if (io) io.to(`trip:${tripId}`).emit('seat:sold', { seats });

    res.json({ ok: true, order_id: order.id, total_amount: order.total_amount });
  } catch (e) {
    const msg = String(e.message || '');
    if (msg.startsWith('seat_already_sold') || msg.startsWith('invalid_seat')) {
      return res.status(409).json({ ok: false, error: msg });
    }
    console.error('checkout error:', e);
    res.status(500).json({ ok: false, error: 'checkout_failed' });
  }
});

module.exports = router;
