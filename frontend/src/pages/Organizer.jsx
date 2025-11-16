import CreateTrip from '../components/CreateTrip';
import './OrganizerPage.css';
export default function Organizer() {
  
  const handleTripCreated = (id) => {
    // I replaced the alert() as it's not ideal
    console.log(`Trip created: ${id}`);
    // You could add a toast notification here later!
  };

  return (
    // 2. This wrapper gives the gradient background
    <div className="organizer-page-wrapper">
      
      {/* 3. This container centers the content and adds gaps */}
      <div className="organizer-container">

        {/* 4. This is the old "panel" now styled as a beautiful header card */}
        <div className="organizer-header-card">
          <h2>Organizer Dashboard</h2>
          <p>Create trips and manage your seat maps.</p>
        </div>
        
        {/* 5. Your CreateTrip component (already styled) fits perfectly below */}
        <CreateTrip onCreated={handleTripCreated} />
        
        {/* You could add more components here, like a list of your trips */}

      </div>
    </div>
  );
}