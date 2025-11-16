import { useEffect, useState } from 'react';
import TripPicker from '../components/TripPicker';
import TripDetails from '../components/TripDetails';
import SeatMap from '../components/SeatMap';
import './Customer.css';

export default function Customer() {
  const [tripId, setTripId] = useState(null);
  const [reloadFlag, setReloadFlag] = useState(0);

  useEffect(() => { setReloadFlag(x => x + 1); }, [tripId]);

  return (
    // 1. This wrapper gives the gradient background
    <div className="booking-page-wrapper">
      {/* 2. This container centers the content and adds gaps */}
      <div className="booking-container">
        
        {/* 3. We REMOVED the old <h2> and <div className="panel"> here.
             The TripPicker component is now its own card.
        */}
        <TripPicker value={tripId} onChange={setTripId} />
        
        {!tripId && (
          // This styles the "Pick a trip" helper message
          <div className="booking-card trip-picker-message">
            Pick a trip to continue.
          </div>
        )}

        {tripId && (
          <>
            <TripDetails tripId={tripId} onRefreshSeatmap={() => setReloadFlag(x => x + 1)} />
            <SeatMap key={tripId + ':' + reloadFlag} tripId={tripId} />
          </>
        )}
      </div>
    </div>
  );
}