import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { API, api } from '../api';
import { useAuth } from '../auth/AuthContext';

// ...
  // fetch trip + seatmap
  const { user } = useAuth();

  useEffect(() => {
    if (!tripId) return;
    Promise.all([api.getTrip(tripId), api.seatmap(tripId, user?.id)])
      .then(([t, sm]) => { setTrip(t); setSeats(sm.seats); })
      .catch(console.error);
    setSelected(new Set());
  }, [tripId, user?.id]);
