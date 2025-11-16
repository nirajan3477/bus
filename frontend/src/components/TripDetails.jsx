import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';

export default function TripDetails({ tripId, onRefreshSeatmap }) {
  const [trip, setTrip] = useState(null);
  const [seatmap, setSeatmap] = useState(null);

  useEffect(() => {
    if (!tripId) return;
    // Reset states when tripId changes
    setTrip(null);
    setSeatmap(null);
    // Fetch new data
    api.getTrip(tripId).then(setTrip).catch(console.error);
    api.seatmap(tripId).then(setSeatmap).catch(console.error);
  }, [tripId]);

  const stats = useMemo(() => {
    if (!seatmap) return { total: 0, sold: 0, held: 0, available: 0 };
    const total = seatmap.seats.length;
    const sold = seatmap.seats.filter(s => s.is_sold).length;
    const held = seatmap.seats.filter(s => !s.is_sold && s.is_held).length;
    const available = total - sold - held;
    return { total, sold, held, available };
  }, [seatmap]);

  if (!tripId) return null;
  if (!trip || !seatmap) {
    return <div className="booking-card">Loading trip details…</div>;
  }

  return (
    <div className="booking-card trip-details">
      <h2>Trip Details</h2>
      
      {/* Replaced .kv with a semantic Definition List */}
      <dl className="trip-details-grid">
        <dt>Route:</dt> <dd>{trip.route_from} → {trip.route_to}</dd>
        <dt>Depart:</dt> <dd>{new Date(trip.depart_at).toLocaleString()}</dd>
        <dt>Arrive:</dt> <dd>{new Date(trip.arrive_at).toLocaleString()}</dd>
        <dt>Bus:</dt> <dd>{trip.bus_type}</dd>
        <dt>Layout:</dt> <dd>{trip.rows} × {trip.cols}</dd>
        <dt>Sale window:</dt> <dd>{new Date(trip.sale_starts_at).toLocaleString()} → {new Date(trip.sale_ends_at).toLocaleString()}</dd>
        <dt>Organizer:</dt> <dd>{trip.organizer_email}</dd>
      </dl>

      <div className="trip-stats">
        <span>Total: {stats.total}</span>
        <span>Sold: {stats.sold}</span>
        <span>Held: {stats.held}</span>
        <span>Available: {stats.available}</span>
      </div>

      <div className="trip-actions">
        <button className="btn btn-ghost" onClick={() => onRefreshSeatmap?.()}>
          Refresh Seatmap
        </button>
        <button className="btn btn-ghost" onClick={() => navigator.clipboard.writeText(tripId)}>
          Copy Trip ID
        </button>
      </div>
    </div>
  );
}