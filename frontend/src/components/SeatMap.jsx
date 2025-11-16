import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { API, api } from '../api';
import { useAuth } from '../auth/AuthContext';

export default function SeatMap({ tripId }) {
  const { user } = useAuth();
  const myId = user?.id || null;

  const [trip, setTrip] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [now, setNow] = useState(Date.now());
  const socketRef = useRef(null);

  const canBuy = useMemo(() => {
    if (selected.size === 0) return false;
    for (const sn of selected) {
      const s = seats.find(x => x.seat_number === sn);
      if (!s || !s.is_held || !s.held_by_me || (s.hold_expAt && s.hold_expAt <= now)) {
        return false;
      }
    }
    return true;
  }, [selected, seats, now]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!tripId) return;
    Promise.all([api.getTrip(tripId), api.seatmap(tripId, myId)])
      .then(([t, sm]) => {
        setTrip(t);
        setSeats(sm.seats);
      })
      .catch(console.error);
    setSelected(new Set());
  }, [tripId, myId]);

  useEffect(() => {
    if (!tripId) return;
    const s = io(API, { transports: ['websocket'] });
    socketRef.current = s;

    s.on('connect', () => {
      s.emit('join', { tripId });
      s.emit('subscribe:trip', { tripId });
    });
    s.on('seat:held', ({ seats: held, expAt, by }) => {
      setSeats(prev => prev.map(x =>
        held.includes(x.seat_number)
          ? { ...x, is_held: true, hold_expAt: expAt, held_by_me: by === myId }
          : x
      ));
    });
    s.on('seat:released', ({ seats: rel }) => {
      setSeats(prev => prev.map(x =>
        rel.includes(x.seat_number)
          ? { ...x, is_held: false, hold_expAt: null, held_by_me: false }
          : x
      ));
    });
    s.on('seat:sold', ({ seats: sold }) => {
      setSeats(prev =>
        prev.map(x =>
          sold.includes(x.seat_number)
            ? { ...x, is_sold: true, is_held: false, hold_expAt: null }
            : x
        )
      );
    });
    s.on('connect_error', () => { /* suppress */ });
    return () => {
      s.removeAllListeners();
      s.close();
      socketRef.current = null;
    };
  }, [tripId, myId]); // Added myId dependency

  const grid = useMemo(() => {
    if (!trip) return [];
    const rows = Array.from({ length: trip.rows }, (_, r) => String.fromCharCode(65 + r));
    const cols = Array.from({ length: trip.cols }, (_, c) => c + 1);
    return rows.map(letter => cols.map(cn => `${letter}${cn}`));
  }, [trip]);

  function toggle(seat) {
    const info = seats.find(s => s.seat_number === seat);
    if (!info || info.is_sold) return;
    if (info.is_held && !info.held_by_me) return;
    const next = new Set(selected);
    if (next.has(seat)) next.delete(seat);
    else next.add(seat);
    setSelected(next);
  }

  async function doHold() {
    if (!selected.size) return;
    const sel = Array.from(selected);
    try {
      const r = await api.hold(tripId, sel, 120000);
      const sm = await api.seatmap(tripId, myId);
      setSeats(sm.seats);
      setSelected(new Set(sel.filter(s => !r.acquired.includes(s))));
    } catch (e) { alert(e.message); }
  }

  async function doRelease() {
    if (!selected.size) return;
    const sel = Array.from(selected);
    try {
      await api.release(tripId, sel);
      const sm = await api.seatmap(tripId, myId);
      setSeats(sm.seats);
      setSelected(new Set());
    } catch (e) { alert(e.message); }
  }

  async function doBuy() {
    if (!canBuy) {
      alert('Please hold the selected seats first (or your hold may have expired).');
      return;
    }
    if (!selected.size) return;
    const sel = Array.from(selected);
    try {
      const email = user?.email || 'guest@example.com';
      const name = user?.name || (user?.email?.split('@')[0] || 'Guest');
      const r = await api.checkout(tripId, sel, { buyer_email: email, buyer_name: name });
      alert(`Order ${r.order_id} placed. Amount: ₹${(r.total_amount / 100).toFixed(2)}`);
      const sm = await api.seatmap(tripId, myId);
      setSeats(sm.seats);
      setSelected(new Set());
    } catch (e) { alert(e.message); }
  }

  function leftMs(s) {
    return s.hold_expAt ? Math.max(0, s.hold_expAt - now) : 0;
  }

  if (!tripId) return null;
  if (!trip) return <div className="booking-card">Loading seat map…</div>;

  return (
    <div className="booking-card seat-map-card">
      <div className="seat-map-header">
        <div className="seat-map-header-title">
          <h2>{trip.route_from} → {trip.route_to}</h2>
          <p>
            {new Date(trip.depart_at).toLocaleString()} · {trip.bus_type}
          </p>
        </div>
        <div className="legend">
          <div className="legend-item"><span className="legend-box seat available"></span> Available</div>
          <div className="legend-item"><span className="legend-box seat held"></span> Held</div>
          <div className="legend-item"><span className="legend-box seat sold"></span> Sold</div>
          <div className="legend-item"><span className="legend-box seat selected"></span> Selected</div>
        </div>
      </div>

      <div className="seat-grid-container">
        <div className="seat-grid" style={{ gridTemplateColumns: `repeat(${trip.cols}, minmax(50px, 1fr))` }}>
          {grid.map((row, ri) => (
            // Using <React.Fragment> or <div className="seat-grid-row">
            // is better for ARIA grid roles, but 'contents' is simplest
            <div className="seat-grid-row" key={ri}> 
              {row.map((num) => {
                const s = seats.find(x => x.seat_number === num);
                const isHeldByMe = s?.is_held && s?.held_by_me;
                const cls = [
                  'seat',
                  s?.is_sold ? 'sold' : (s?.is_held ? (isHeldByMe ? 'held held-by-me' : 'held') : 'available'),
                  selected.has(num) ? 'selected' : '',
                ].join(' ');
                
                return (
                  <button
                    key={num}
                    className={cls}
                    onClick={() => toggle(num)}
                    disabled={!s || s.is_sold || (s.is_held && !isHeldByMe)}
                  >
                    <div className="label">{num}</div>
                    {s?.is_held && leftMs(s) > 0 && (
                      <div className="timer">{Math.ceil(leftMs(s) / 1000)}s</div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="seat-map-actions">
        <button className="btn btn-secondary" onClick={doHold} disabled={!selected.size}>
          Hold ({selected.size})
        </button>
        <button className="btn btn-secondary" onClick={doRelease} disabled={!selected.size}>
          Release
        </button>
        <button className="btn btn-primary" onClick={doBuy} disabled={!canBuy}>
          Buy
        </button>
      </div>
    </div>
  );
}