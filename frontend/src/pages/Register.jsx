import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import './Register.css';

export default function Register() {
  // --- Your Existing Logic ---
  const nav = useNavigate();
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('customer');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setErr('');
    try {
      const u = await register({ email, password, role, name });
      nav(u.role === 'organizer' ? '/organizer' : '/customer');
    } catch (e2) { setErr(e2.message); }
  }
  // --- End of Logic ---

  return (
    // 2. This is the main page wrapper
    <div className="register-page-wrapper">
      
      {/* 3. This wrapper creates the glowing border */}
      <div className="register-glow-wrapper">
        
        {/* 4. This is the main form card */}
        <div className="register-form-container">
          <form className="register-form" onSubmit={submit}>
            
            <h2>Create Account</h2>
            
            <div className="input-group">
              <label htmlFor="name">Name</label>
              <input 
                type="text" 
                id="name" 
                placeholder="Your Name" 
                required 
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label htmlFor="email">Email</label>
              <input 
                type="email" 
                id="email" 
                placeholder="you@email.com" 
                required 
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
            
            <div className="input-group">
              <label htmlFor="password">Password</label>
              <input 
                type="password" 
                id="password" 
                placeholder="••••••••" 
                required 
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label htmlFor="role">Role</label>
              <select 
                id="role" 
                className="role-select" 
                value={role} 
                onChange={e => setRole(e.target.value)}
              >
                <option value="customer">Customer</option>
                <option value="organizer">Organizer</option>
              </select>
            </div>

            {err && <div className="error">{err}</div>}
            
            <button type="submit" className="register-button">
              Create Account
            </button>
            
            <p className="login-link">
              Have an account? <Link to="/login">Login</Link>
            </p>
            
          </form>
        </div>
      </div>
    </div>
  );
}