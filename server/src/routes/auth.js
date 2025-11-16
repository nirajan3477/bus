const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function sign(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/auth/register', async (req, res) => {
  try {
    const { email, password, role = 'customer', name } = req.body || {};
    if (!email || !password) return res.status(400).json({ ok: false, error: 'missing_email_or_password' });
    if (!['organizer','customer'].includes(role)) return res.status(400).json({ ok: false, error: 'invalid_role' });

    const exists = await User.findOne({ where: { email } });
    if (exists) return res.status(409).json({ ok: false, error: 'email_in_use' });

    const password_hash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, password_hash, role, name: name || null });

    return res.status(201).json({ ok: true, token: sign(user), user: { id: user.id, email: user.email, role: user.role, name: user.name } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'internal_error' });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ ok: false, error: 'missing_email_or_password' });

    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ ok: false, error: 'invalid_credentials' });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ ok: false, error: 'invalid_credentials' });

    return res.json({ ok: true, token: sign(user), user: { id: user.id, email: user.email, role: user.role, name: user.name } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: 'internal_error' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ ok: true, user: req.user });
});

module.exports = router;
