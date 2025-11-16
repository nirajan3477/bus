import { useEffect, useState } from 'react';
import { api } from '../api';

export default function TripPicker({ value, onChange }) {
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    api.listTrips().then(setTrips).catch(console.error);
  }, []);

  return (
    // This is now the card
    <div className="booking-card trip-selector-card">
      <h2>Book a Trip</h2>
      <label htmlFor="trip-select">Trip:</label>
      <select
        id="trip-select"
        className="trip-dropdown" // 👈 Styled dropdown
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">-- select --</option>
        {trips.map(t => (
          <option key={t.id} value={t.id}>
            {t.route_from} → {t.route_to} · {new Date(t.depart_at).toLocaleString()}
          </option>
        ))}
      </select>
    </div>
  );
}