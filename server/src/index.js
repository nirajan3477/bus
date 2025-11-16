// server/src/index.js
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
//OofJJWvB6upvGawO
const express = require('express');
const cors = require('cors');
const http = require('http');

const { testDb } = require('./db.js');
const { syncModels } = require('./models');
const tripsRouter = require('./routes/trips');
// const checkoutRouter = require('./routes/checkout');
const holdsRouter = require('./routes/holds');
const authRouter = require('./routes/auth');
const { createSocketServer } = require('./realtime/socket');

const app = express();


const defaultOrigins = [
  'https://busticketbookingprashant.onrender.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
const allowedOrigins = (process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(s => s.trim()).filter(Boolean)
  : defaultOrigins
);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  try {
    const host = new URL(origin).hostname;
    for (const o of allowedOrigins) {
      try { if (new URL(o).hostname === host) return true; } catch {}
    }
  } catch {}
  return false;
}

const corsOptions = {
  origin: (origin, cb) => isAllowedOrigin(origin) ? cb(null, true) : cb(new Error(`CORS blocked: ${origin}`)),
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','x-user-id'],
  credentials: true,
  maxAge: 86400,
};

app.use(cors(corsOptions));


app.use((req, res, next) => {
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());


app.use('/api', authRouter);
app.use('/api/trips', tripsRouter);
app.use('/api/trips', holdsRouter);

app.get('/health', async (_req, res) => {
  try { await testDb(); res.json({ ok: true, db: 'up' }); }
  catch (e) { res.status(500).json({ ok: false, db: 'down', error: e.message }); }
});


const server = http.createServer(app);
const io = createSocketServer(server);

if (io?.engine?.opts) {
  io.engine.opts.cors = io.engine.opts.cors || {};
  io.engine.opts.cors.origin = allowedOrigins;
  io.engine.opts.cors.methods = ['GET','POST'];
  io.engine.opts.cors.credentials = true;
}
app.set('io', io);

/** ---- Start ---- */
const PORT = process.env.PORT || 8080;
server.listen(PORT, async () => {
  try {
    await testDb();
    if (process.env.SYNC_ALTER === 'true' || process.env.SYNC_FORCE === 'true') {
      await syncModels();
      console.log('🗃️  Sequelize sync complete');
    }
    console.log(`✅ API + WS on http://localhost:${PORT}`);
    console.log('CORS allowlist:', allowedOrigins.join(', '));
  } catch (e) {
    console.error('❌ Startup failed:', e);
  }
});
