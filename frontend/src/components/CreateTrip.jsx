import { useState } from 'react';
import { api, localToISOZ } from '../api';
import './CreateTrip.css'; // 👈 1. Import the new stylesheet

export default function CreateTrip({ onCreated }) {
  const [form, setForm] = useState({
    route_from: 'Delhi',
    route_to: 'Jaipur',
    depart_at_local: '2025-09-12T09:00',
    arrive_at_local: '2025-09-12T14:00',
    bus_type: 'AC Seater 2x2',
    rows: 8,
    cols: 4,
    sale_starts_at_local: '2025-09-01T00:00',
    sale_ends_at_local: '2025-09-30T23:59',
    organizer_email: 'org@example.com',
    seat_price: 59900,
    seat_prices_json: '' 
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  function set(k, v) { setForm(s => ({ ...s, [k]: v })); }

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      let seat_prices = undefined;
      if (form.seat_prices_json.trim()) {
        try { seat_prices = JSON.parse(form.seat_prices_json); }
        catch { throw new Error('seat_prices_json is not valid JSON'); }
      }
      const payload = {
        route_from: form.route_from,
        route_to: form.route_to,
        depart_at: localToISOZ(form.depart_at_local),
        arrive_at: localToISOZ(form.arrive_at_local),
        bus_type: form.bus_type,
        rows: Number(form.rows),
        cols: Number(form.cols),
        sale_starts_at: localToISOZ(form.sale_starts_at_local),
        sale_ends_at: localToISOZ(form.sale_ends_at_local),
        organizer_email: form.organizer_email,
        seat_price: Number(form.seat_price),
        ...(seat_prices ? { seat_prices } : {})
      };
      const r = await api.createTrip(payload);
      onCreated?.(r.trip_id);
    } catch (e2) {
      setErr(e2.message || String(e2));
    } finally {
      setBusy(false);
    }
  }

  // 2. Replaced 'panel' with 'create-trip-card'
  return (
    <div className="create-trip-card">
      <h2>Organizer · Create Trip</h2>
      <form className="form" onSubmit={submit}>
        
        {/* 3. Replaced 'grid2' with 'form-grid' and restructured all inputs */}
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="route_from">From</label>
            <input id="route_from" className="form-input" value={form.route_from} onChange={e=>set('route_from', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="route_to">To</label>
            <input id="route_to" className="form-input" value={form.route_to} onChange={e=>set('route_to', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="depart_at">Depart (local)</label>
            <input id="depart_at" type="datetime-local" className="form-input" value={form.depart_at_local} onChange={e=>set('depart_at_local', e.target.value)} />
          </div>
          
          <div className="form-group">
            <label htmlFor="arrive_at">Arrive (local)</label>
            <input id="arrive_at" type="datetime-local" className="form-input" value={form.arrive_at_local} onChange={e=>set('arrive_at_local', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="bus_type">Bus type</label>
            <input id="bus_type" className="form-input" value={form.bus_type} onChange={e=>set('bus_type', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="org_email">Organizer email</label>
            <input id="org_email" type="email" className="form-input" value={form.organizer_email} onChange={e=>set('organizer_email', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="rows">Rows</label>
            <input id="rows" type="number" min="1" className="form-input" value={form.rows} onChange={e=>set('rows', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="cols">Cols</label>
            <input id="cols" type="number" min="1" className="form-input" value={form.cols} onChange={e=>set('cols', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="sale_start">Sale start (local)</label>
            <input id="sale_start" type="datetime-local" className="form-input" value={form.sale_starts_at_local} onChange={e=>set('sale_starts_at_local', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="sale_end">Sale end (local)</label>
            <input id="sale_end" type="datetime-local" className="form-input" value={form.sale_ends_at_local} onChange={e=>set('sale_ends_at_local', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="seat_price">Seat price (paise)</label>
            <input id="seat_price" type="number" min="0" className="form-input" value={form.seat_price} onChange={e=>set('seat_price', e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="seat_overrides">Seat price overrides (JSON)</label>
            <textarea 
              id="seat_overrides"
              className="form-input"
              rows={3} 
              placeholder='{"A1":69900}' 
              value={form.seat_prices_json} 
              onChange={e=>set('seat_prices_json', e.target.value)} 
            />
          </div>
        </div>

        {err && <div className="error">{err}</div>}
        
        {/* 4. Styled the button and actions container */}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Creating…' : 'Create Trip'}
          </button>
        </div>
      </form>
    </div>
  );
}