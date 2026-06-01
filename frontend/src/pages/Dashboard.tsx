import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useGeolocation } from '../hooks/useGeolocation';
import { useLiveTimer, formatMinutes, formatStopwatch } from '../hooks/useLiveTimer';
import api from '../services/api';

interface Entry {
  id: string;
  type: 'IN' | 'OUT';
  createdAt: string;
  duration: number | null;
}

interface Status {
  isClockedIn: boolean;
  clockedInSince: string | null;
  todayMinutes: number;
  weekMinutes: number;
}

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const { location, error: geoError } = useGeolocation();
  const [myEntries, setMyEntries] = useState<Entry[]>([]);
  const [status, setStatus] = useState<Status | null>(null);
  const [msg, setMsg] = useState({ text: '', isError: false });
  const navigate = useNavigate();

  // Cronómetro en vivo de la sesión abierta
  const liveSeconds = useLiveTimer(status?.isClockedIn ? status.clockedInSince : null);

  // Minutos de hoy = lo que dice el backend + los minutos vivos de la sesión actual
  const liveTodayMinutes = status
    ? status.todayMinutes + (status.isClockedIn ? Math.floor(liveSeconds / 60) : 0)
    : 0;
  const liveWeekMinutes = status
    ? status.weekMinutes + (status.isClockedIn ? Math.floor(liveSeconds / 60) : 0)
    : 0;

  const handleAuthError = (err: any) => {
    if (err.response?.status === 401) {
      logout();
      navigate('/login');
      return true;
    }
    return false;
  };

  const fetchAll = async () => {
    try {
      const [histRes, statusRes] = await Promise.all([
        api.get('/entries/me'),
        api.get('/entries/status'),
      ]);
      setMyEntries(histRes.data);
      setStatus(statusRes.data);
    } catch (err) {
      if (!handleAuthError(err)) console.error(err);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFichar = async (type: 'IN' | 'OUT') => {
    try {
      const res = await api.post('/entries', { type, lat: location?.lat, lng: location?.lng });
      setMsg({ text: res.data.message, isError: false });
      fetchAll();
    } catch (err: any) {
      if (handleAuthError(err)) return;
      setMsg({ text: err.response?.data?.message || 'Error en el fichaje.', isError: true });
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6">
      <header className="max-w-5xl mx-auto flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-slate-800/50 border border-slate-700/50 p-5 rounded-2xl mb-8">
        <div>
          <h1 className="text-xl font-extrabold text-white">🏢 {user?.companyName}</h1>
          <p className="text-xs text-slate-400">{user?.email} • <span className="text-emerald-400 font-bold">{user?.role}</span></p>

          {user?.role === 'ADMIN' && (
            <p className="mt-1 text-xs text-indigo-300 font-semibold bg-indigo-500/10 px-2 py-0.5 rounded-md inline-block border border-indigo-500/20">
              Código de invitación: <span className="font-mono font-bold tracking-wider text-white bg-slate-950 px-1.5 py-0.5 rounded-sm ml-1 select-all">{user?.companyCode}</span>
            </p>
          )}
        </div>
        <div className="flex gap-3 w-full md:w-auto justify-end">
          {user?.role === 'ADMIN' && <button onClick={() => navigate('/admin')} className="bg-blue-600/20 text-blue-400 border border-blue-500/30 px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-600/30 transition cursor-pointer">Supervisar Plantilla 🛡️</button>}
          <button onClick={handleLogout} className="bg-rose-600/20 text-rose-400 border border-rose-500/30 px-4 py-2 rounded-xl text-sm font-bold hover:bg-rose-600/30 transition cursor-pointer">Salir</button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto space-y-6">
        {msg.text && (
          <div className={`p-4 rounded-xl text-center font-bold text-sm border ${msg.isError ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'}`}>
            {msg.text}
          </div>
        )}
        {geoError && <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl text-sm text-center">{geoError}</div>}

        {/* Tarjeta de estado en vivo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`md:col-span-1 p-6 rounded-3xl border flex flex-col items-center justify-center text-center transition ${status?.isClockedIn ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-800/30 border-slate-700/50'}`}>
            <span className={`text-xs font-bold uppercase tracking-wider ${status?.isClockedIn ? 'text-emerald-400' : 'text-slate-400'}`}>
              {status?.isClockedIn ? '● Fichado' : '○ Fuera'}
            </span>
            <div className="text-3xl font-black font-mono mt-2 text-white">
              {status?.isClockedIn ? formatStopwatch(liveSeconds) : '--:--:--'}
            </div>
            <span className="text-xs text-slate-500 mt-1">Sesión actual</span>
          </div>

          <div className="p-6 rounded-3xl border bg-slate-800/30 border-slate-700/50 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Hoy</span>
            <div className="text-3xl font-black mt-2 text-blue-400">{formatMinutes(liveTodayMinutes)}</div>
            <span className="text-xs text-slate-500 mt-1">Trabajado hoy</span>
          </div>

          <div className="p-6 rounded-3xl border bg-slate-800/30 border-slate-700/50 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Esta semana</span>
            <div className="text-3xl font-black mt-2 text-cyan-400">{formatMinutes(liveWeekMinutes)}</div>
            <span className="text-xs text-slate-500 mt-1">Acumulado semanal</span>
          </div>
        </div>

        {/* Botones de fichaje (deshabilitados según estado) */}
        <div className="bg-slate-800/30 border border-slate-700/50 p-8 rounded-3xl text-center">
          <h2 className="text-lg font-semibold text-slate-300 mb-6">Registro de Jornada</h2>
          <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
            <button
              onClick={() => handleFichar('IN')}
              disabled={status?.isClockedIn}
              className="bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-4 rounded-2xl font-black shadow-lg shadow-emerald-900/30 hover:opacity-90 transition cursor-pointer text-lg disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Entrada 🚪
            </button>
            <button
              onClick={() => handleFichar('OUT')}
              disabled={!status?.isClockedIn}
              className="bg-gradient-to-r from-orange-600 to-amber-500 text-white py-4 rounded-2xl font-black shadow-lg shadow-orange-900/30 hover:opacity-90 transition cursor-pointer text-lg disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Salida 🏁
            </button>
          </div>
        </div>

        {/* Historial */}
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-700/50"><h3 className="font-bold text-slate-200">Historial Reciente</h3></div>
          <table className="w-full text-left text-sm text-slate-400">
            <thead className="bg-slate-800 text-slate-300 text-xs font-bold uppercase">
              <tr>
                <th className="p-4">Acción</th>
                <th className="p-4">Fecha y Hora</th>
                <th className="p-4">Cómputo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {myEntries.map((e) => (
                <tr key={e.id} className="hover:bg-slate-800/20">
                  <td className="p-4"><span className={`px-2 py-1 rounded-md text-xs font-black ${e.type === 'IN' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'}`}>{e.type}</span></td>
                  <td className="p-4">{new Date(e.createdAt).toLocaleString()}</td>
                  <td className="p-4 text-slate-300">{e.duration ? formatMinutes(e.duration) : '—'}</td>
                </tr>
              ))}
              {myEntries.length === 0 && (
                <tr><td colSpan={3} className="p-6 text-center text-slate-500">Aún no hay fichajes registrados.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}