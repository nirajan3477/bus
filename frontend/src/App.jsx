import { BrowserRouter, Routes, Route, Link, useNavigate, Navigate, NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from './api';
import { AuthProvider, useAuth, RequireAuth } from './auth/AuthContext';
import Login from "@/pages/Login.jsx";
import Register from "@/pages/Register.jsx";
import Organizer from "@/pages/Organizer.jsx";
import Customer from "@/pages/Customer.jsx";

// 👇 1. Import the new stylesheet
import './Header.css'; 

// 👇 2. This is the new, styled Header component
function Header() {
  const nav = useNavigate();
  const { user, logout } = useAuth();
  
  return (
    <div className="header-navbar">
      <div className="header-nav-left">
        <Link to="/" className="header-logo">Bus Ticketing</Link>
        <div className="header-nav-links">
          {/* We use NavLink so the ".active" class works! */}
          <NavLink to="/">Home</NavLink>
          <NavLink to="/customer">Customer</NavLink>
          <NavLink to="/organizer">Organizer</NavLink>
        </div>
      </div>
      <div className="header-nav-right">
        {user ? (
          <>
            <span className="header-user-info">{user.email} · {user.role}</span>
            <button 
              className="btn-logout" 
              onClick={()=>{ logout(); nav('/login'); }}>
              Logout
            </button>
          </>
        ) : (
          <div className="header-auth-links">
            <NavLink to="/login">Login</NavLink>
            <span>·</span>
            <NavLink to="/register">Register</NavLink>
          </div>
        )}
      </div>
    </div>
  );
}

// Your existing Home component (no changes)
function Home() {
  const [status, setStatus] = useState('Checking…');
  useEffect(() => {
    api.health()
      .then(j => setStatus(j.ok ? `OK (DB: ${j.db})` : 'Down'))
      .catch(() => setStatus('Down'));
  }, []);
  
  // You can wrap this in the card style from other pages if you like!
  // e.g., <div className="page-wrapper"><div className="page-container">...
  return <div className="panel" style={{padding: '2rem'}}>Backend health: <b>{status}</b></div>;
}

// Your existing App component (no changes)
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Header />
        <Routes>
          {/* redirect / to /login */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          <Route path="/login" element={<Login />}/>
          <Route path="/register" element={<Register />}/>
          <Route path="/organizer" element={
            <RequireAuth role="organizer"><Organizer /></RequireAuth>
          }/>
          <Route path="/customer" element={
            <RequireAuth role="customer"><Customer /></RequireAuth>
          }/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}