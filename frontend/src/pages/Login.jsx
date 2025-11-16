import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext.jsx'; // Using your auth context
import './Login.css'; // The new attractive stylesheet

export default function Login() {
  // --- All your existing logic ---
  const nav = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setErr('');
    try {
      const u = await login(email, password);
      nav(u.role === 'organizer' ? '/organizer' : '/customer');
    } catch (e2) { 
      // 👇 FIXED: I fixed a small bug here (it was e.message, should be e2.message)
      setErr(e2.message || 'Failed to login'); 
    }
  }
  // --- End of your logic ---

  return (
    // This wrapper provides the dark background and centers the form
    <div className="login-page-wrapper">
      
      {/* This wrapper creates the glowing gradient border */}
      <div className="login-glow-wrapper">
        
        {/* This is the main form container */}
        <div className="login-form-container">
          
          {/* We add your onSubmit handler to the form */}
          <form className="login-form" onSubmit={submit}>
            
            <h2>Login</h2>
            
            <div className="input-group">
              <label htmlFor="email">Email</label>
              <input 
                type="email" 
                id="email" 
                placeholder="you@email.com" 
                required 
                value={email} // <-- Added your value
                onChange={e => setEmail(e.target.value)} // <-- Added your onChange
              />
            </div>
            
            <div className="input-group">
              <label htmlFor="password">Password</label>
              <input 
                type="password" 
                id="password" 
                placeholder="••••••••" 
                required 
                value={password} // <-- Added your value
                onChange={e => setPassword(e.target.value)} // <-- Added your onChange
              />
            </div>

            {/* Added your error message display */}
            {err && <div className="error">{err}</div>}
            
            <button type="submit" className="login-button">
              Login
            </button>
            
            <p className="register-link">
              No account? 
              {/* Replaced the <a> tag with your <Link> component */}
              <Link to="/register">Register</Link>
            </p>
            
          </form>
        </div>
      </div>
    </div>
  );
}