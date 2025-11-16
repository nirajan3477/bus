const express = require("express");
const router = express.Router();
const { sequelize, Trip, Seat, OrderItem } = require("../models");
const { redis, holdKey } = require("../lib/redis");
const { requireAuth, requireRole } = require("../middleware/auth");

const { Op } = require('sequelize');
const { Order } = require('../models');

// helper: A1, A2, ... B1, ...
function labelFor(rowIdx, colIdx) {
  const rowLetter = String.fromCharCode(65 + rowIdx); // 65 = 'A'
  return `${rowLetter}${colIdx + 1}`;
}

/**
 * POST /api/trips
 * Create a trip and generate seats.
 * Body:
 * {
 *   route_from, route_to, depart_at, arrive_at,
 *   bus_type, rows, cols,
 *   sale_starts_at, sale_ends_at,
 *   organizer_email,
 *   seat_price,                  // integer (paise)
 *   seat_prices? { A1: 12000 }   // optional map to override specific seats
 * }
 */
router.post("/", requireAuth, requireRole("organizer"), async (req, res) => {
  const {
    route_from,
    route_to,
    depart_at,
    arrive_at,
    bus_type,
    rows,
    cols,
    sale_starts_at,
    sale_ends_at,
    organizer_email, // ignore if provided
    seat_price,
    seat_prices = {},
  } = req.body || {};

  const organizerEmail = req.user.email;

  // minimal validation
  const required = {
    route_from,
    route_to,
    depart_at,
    arrive_at,
    bus_type,
    rows,
    cols,
    sale_starts_at,
    sale_ends_at,
    organizer_email: organizerEmail, // 👈 ensure exists
    seat_price,
  };
  for (const [k, v] of Object.entries(required)) {
    if (v === undefined || v === null || v === "") {
      return res.status(400).json({ ok: false, error: `missing_${k}` });
    }
  }

  try {
    const result = await sequelize.transaction(async (t) => {
      const trip = await Trip.create(
        {
          route_from,
          route_to,
          depart_at,
          arrive_at,
          bus_type,
          rows,
          cols,
          sale_starts_at,
          sale_ends_at,
          organizer_email: organizerEmail, // 👈 enforce source of truth
        },
        { transaction: t }
      );

      const seats = [];
      for (let r = 0; r < Number(rows); r++) {
        for (let c = 0; c < Number(cols); c++) {
          const seat_number = labelFor(r, c);
          const price = seat_prices[seat_number] ?? Number(seat_price);
          seats.push({ trip_id: trip.id, seat_number, price });
        }
      }
      await Seat.bulkCreate(seats, { transaction: t });

      return trip;
    });

    res.status(201).json({ ok: true, trip_id: result.id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

/**
 * GET /api/trips
 * List trips (basic info).
 */
router.get("/", async (_req, res) => {
  const trips = await Trip.findAll({
    order: [["depart_at", "ASC"]],
  });
  res.json(trips);
});

/**
 * GET /api/trips/:tripId
 * Trip detail (without seats list).
 */
router.get("/:tripId", async (req, res) => {
  const trip = await Trip.findByPk(req.params.tripId);
  if (!trip) return res.status(404).json({ ok: false, error: "not_found" });
  res.json(trip);
});

/**
 * GET /api/trips/:tripId/seatmap
 * Seats with SQL-derived sold status.
 * (Held status will be added later from Redis.)
 */
router.get("/:tripId/seatmap", async (req, res) => {
  const { tripId } = req.params;
  const me = (req.user && req.user.id) || req.headers["x-user-id"] || null;

  const seats = await Seat.findAll({
    where: { trip_id: tripId },
    include: [{ model: OrderItem, attributes: ["id"], required: false }],
    order: [["seat_number", "ASC"]],
  });

  const payload = seats.map((s) => ({
    seat_id: s.id,
    seat_number: s.seat_number,
    price: s.price,
    is_sold: !!s.OrderItem,
    is_held: false,
    hold_expAt: null,
    held_by_me: false,
  }));

  // overlay holds from Redis with ownership
  if (redis) {
    const keys = seats.map((s) => holdKey(tripId, s.seat_number));
    const values = keys.length ? await redis.mget(keys) : [];
    values.forEach((val, idx) => {
      if (!val) return;
      try {
        const data = typeof val === "string" ? JSON.parse(val) : val;
        payload[idx].is_held = true;
        payload[idx].hold_expAt = data.expAt ?? null;
        payload[idx].held_by_me = !!me && data.by === me;
      } catch (_) {}
    });
  }

  res.json({ trip_id: tripId, seats: payload });
});

router.post('/:tripId/checkout', requireAuth, async (req, res) => {
  const { tripId } = req.params;
  const seats = Array.isArray(req.body.seats) ? Array.from(new Set(req.body.seats)) : [];
  const { buyer_email, buyer_name } = req.body;
  const userId = req.user.id;

  if (!seats.length) return res.status(400).json({ ok: false, error: 'no_seats' });
  if (!buyer_email)   return res.status(400).json({ ok: false, error: 'buyer_email_required' });

  try {
    const trip = await Trip.findByPk(tripId);
    if (!trip) return res.status(404).json({ ok: false, error: 'trip_not_found' });

    const now = Date.now();
    if (now < new Date(trip.sale_starts_at).getTime()) {
      return res.status(400).json({ ok: false, error: 'sale_not_started' });
    }
    if (now > new Date(trip.sale_ends_at).getTime()) {
      return res.status(400).json({ ok: false, error: 'sale_ended' });
    }

    // Verify all holds belong to me & are still valid
    const vals = await redis.mget(seats.map(s => holdKey(tripId, s)));
    for (let i = 0; i < seats.length; i++) {
      const raw = vals[i];
      if (!raw) return res.status(409).json({ ok: false, error: 'hold_missing', seat: seats[i] });
      let data;
      try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; }
      catch { return res.status(409).json({ ok: false, error: 'hold_corrupt', seat: seats[i] }); }
      if (data.by !== userId) return res.status(409).json({ ok: false, error: 'hold_owned_by_other', seat: seats[i] });
      if (data.expAt && data.expAt < now) return res.status(409).json({ ok: false, error: 'hold_expired', seat: seats[i] });
    }

    // Transaction: re-check seats and write order
    const order = await sequelize.transaction(async (t) => {
      // Lock the seats rows "FOR UPDATE"
      const seatRows = await Seat.findAll({
        where: { trip_id: tripId, seat_number: { [Op.in]: seats } },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (seatRows.length !== seats.length) {
        const found = new Set(seatRows.map(s => s.seat_number));
        const missing = seats.find(s => !found.has(s));
        throw new Error(`invalid_seat:${missing}`);
      }

      // Check if any of these seats is already sold
      const soldCheck = await OrderItem.findAll({
        where: { seat_id: { [Op.in]: seatRows.map(s => s.id) } },
        transaction: t,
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
        seatRows.map(s => ({ order_id: ord.id, seat_id: s.id, price: s.price })),
        { transaction: t }
      );

      return ord;
    });
    await Promise.all(seats.map(s => redis.del(holdKey(tripId, s))));

    // Broadcast to trip room
    const io = req.app.get('io');
    if (io) io.to(`trip:${tripId}`).emit('seat:sold', { seats });

    res.json({ ok: true, order_id: order.id, total_amount: order.total_amount });
  } catch (e) {
    const msg = String(e?.message || '');
    if (msg.startsWith('seat_already_sold') || msg.startsWith('invalid_seat')) {
      return res.status(409).json({ ok: false, error: msg });
    }
    console.error('checkout error:', e);
    return res.status(500).json({ ok: false, error: 'checkout_failed', detail: msg });
  }
});

module.exports = router;
