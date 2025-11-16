import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken, getUser, setUser } from '../api';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(getUser());
  const [token, setTokenState] = useState(getToken());

  useEffect(() => { setUser(user); }, [user]);
  useEffect(() => { setToken(token); }, [token]);

  const login = async (email, password) => {
    const r = await api.login({ email, password });
    setTokenState(r.token);
    setUserState(r.user);
    return r.user;
  };

  const register = async ({ email, password, role, name }) => {
    const r = await api.register({ email, password, role, name });
    setTokenState(r.token);
    setUserState(r.user);
    return r.user;
  };

  const logout = () => { setTokenState(null); setUserState(null); };

  const value = useMemo(() => ({ user, token, login, register, logout }), [user, token]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() { return useContext(AuthCtx); }

// Route guards
export function RequireAuth({ children, role }) {
  const { user } = useAuth();
  if (!user) return <div className="panel">Please log in.</div>;
  if (role && user.role !== role) return <div className="panel">Forbidden for role: {user.role}</div>;
  return children;
}
