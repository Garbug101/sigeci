// ============================================================
// SIGECI – Página de Login (estilo formal e institucional)
// ============================================================
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { login, isUsingMock } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@sigeci.com');
  const [password, setPassword] = useState('Admin123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const ok = await login(email, password);
    setLoading(false);
    if (ok) {
      navigate('/dashboard');
    } else {
      setError('Credenciales incorrectas. Verifique su usuario y contraseña.');
    }
  };

  const quickLogins = [
    { label: 'Administrador',  email: 'admin@sigeci.com',          password: 'Admin123!' },
    { label: 'Administrativo', email: 'administrativo@sigeci.com',  password: 'Admin123!' },
    { label: 'Profesional',    email: 'profesional@sigeci.com',     password: 'Admin123!' },
    { label: 'Enfermero/a',    email: 'enfermero@sigeci.com',       password: 'Admin123!' },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Encabezado institucional */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-slate-800 rounded mb-4">
            <span className="text-white font-black text-2xl tracking-tighter">S</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800 tracking-wide">SIGECI</h1>
          <p className="text-slate-500 text-xs mt-1 tracking-wide uppercase">
            Sistema de Gestión de Centro Institucional
          </p>
        </div>

        {/* Tarjeta de login */}
        <div className="bg-white border border-gray-200 rounded shadow-sm p-7">
          <h2 className="text-sm font-semibold text-gray-700 mb-5 uppercase tracking-wider">
            Acceso al Sistema
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5 uppercase tracking-wide">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@sigeci.com"
                required
                className="w-full border border-gray-300 rounded px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-slate-400 focus:border-slate-400 transition bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5 uppercase tracking-wide">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full border border-gray-300 rounded px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-slate-400 focus:border-slate-400 transition bg-gray-50"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded px-3 py-2.5 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2.5 rounded text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Verificando...' : 'Ingresar'}
            </button>
          </form>

          {/* Accesos rápidos solo en modo demo */}
          {isUsingMock && (
            <div className="mt-6 pt-5 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-3 uppercase tracking-wide">
                Accesos de prueba
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {quickLogins.map((q) => (
                  <button
                    key={q.label}
                    onClick={() => { setEmail(q.email); setPassword(q.password); }}
                    className="text-xs font-medium py-1.5 px-2 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors text-left truncate"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Pie */}
        <div className="mt-5 text-center space-y-1">
          <p className="text-slate-400 text-xs">
            © {new Date().getFullYear()} SIGECI · Todos los derechos reservados
          </p>
          <p className="text-xs">
            {isUsingMock ? (
              <span className="text-amber-500">Modo demo — sin conexión al servidor</span>
            ) : (
              <span className="text-emerald-600">Conectado al servidor</span>
            )}
          </p>
        </div>

      </div>
    </div>
  );
}
