import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  employee_id: number | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,    setUser]    = useState<User | null>(null);
  const [token,   setToken]   = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Al iniciar — restaurar sesión si el token es válido
  useEffect(() => {
    const savedToken = localStorage.getItem('sigeci_token');
    const savedUser  = localStorage.getItem('sigeci_user');

    if (savedToken && savedUser) {
      // Verificar si el token está expirado
      if (isTokenExpired(savedToken)) {
        // Token expirado — limpiar y redirigir al login
        localStorage.removeItem('sigeci_token');
        localStorage.removeItem('sigeci_user');
        setLoading(false);
        return;
      }
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setToken(savedToken);
      } catch {
        localStorage.removeItem('sigeci_token');
        localStorage.removeItem('sigeci_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch('/api/v1/auth/login', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (data.success && data.data?.token) {
        const { token: newToken, user: newUser } = data.data;
        localStorage.setItem('sigeci_token', newToken);
        localStorage.setItem('sigeci_user',  JSON.stringify(newUser));
        setToken(newToken);
        setUser(newUser);
        return { success: true };
      }

      return { success: false, message: data.message || 'Credenciales incorrectas' };

    } catch {
      // Backend no disponible — intentar con credenciales demo
      if (email === 'admin@sigeci.com' && password === 'Admin123!') {
        const demoUser: User = {
          id: 1, email: 'admin@sigeci.com',
          name: 'Administrador SIGECI',
          role: 'administrador', employee_id: null,
        };
        const demoToken = 'demo-token-' + Date.now();
        localStorage.setItem('sigeci_token', demoToken);
        localStorage.setItem('sigeci_user',  JSON.stringify(demoUser));
        setToken(demoToken);
        setUser(demoUser);
        return { success: true };
      }
      return { success: false, message: 'No se pudo conectar al servidor' };
    }
  };

  const logout = () => {
    localStorage.removeItem('sigeci_token');
    localStorage.removeItem('sigeci_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user, token, login, logout,
      isAuthenticated: !!user,
      loading,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

export default AuthContext;