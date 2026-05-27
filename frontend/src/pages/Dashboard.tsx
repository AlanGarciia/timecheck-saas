import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useGeolocation } from '../hooks/useGeolocation';
import api from '../services/api';

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const { location, error: geoError } = useGeolocation();
  const [myEntries, setMyEntries] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const fetchHistory = async () => {
    try {
      const res = await api.get('/entries/me');
      setMyEntries(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchHistory(); }, []);

  const handleFichar = async (type: 'IN' | 'OUT') => {
    try {
      const res = await api.post('/entries', { type, lat: location?.lat, lng: location?.lng });
      setMsg(res.data.message);
      fetchHistory();
    } catch (err) {
      setMsg('Error en el fichaje.');
    }
  };

  const handleLogout = async () => {
    await api.post('/auth/logout');
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6">
      <header className="max-w-5xl mx-auto flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-slate-800/50 border border-slate-700/50 p-5 rounded-2xl mb-8">
        <div>
          <h1 className="text-xl font-extrabold text-white">🏢 {user?.companyName}</h1>
          <p className="text-xs text-slate-400">{user?.email} • <span className="text-emerald-400 font-bold">{user?.role}</span></p>
          
          {/* Si es administrador, le mostramos su código único en el panel */}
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
        {msg && <div className="p-4 rounded-xl text-center font-bold text-sm bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">{msg}</div>}
        {geoError && <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl text-sm text-center">{geoError}</div>}

        <div className="bg-slate-800/30 border border-slate-700/50 p-8 rounded-3xl text-center">
          <h2 className="text-lg font-semibold text-slate-300 mb-6">Registro de Jornada</h2>
          <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
            <button onClick={() => handleFichar('IN')} className="bg-linear-to-r from-emerald-600 to-teal-500 text-white py-4 rounded-2xl font-black shadow-lg shadow-emerald-900/30 hover:opacity-90 transition cursor-pointer text-lg">Entrada 🚪</button>
            <button onClick={() => handleFichar('OUT')} className="bg-linear-to-r from-orange-600 to-amber-500 text-white py-4 rounded-2xl font-black shadow-lg shadow-orange-900/30 hover:opacity-90 transition cursor-pointer text-lg">Salida 🏁</button>
          </div>
        </div>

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
              {myEntries.map((e: any) => (
                <tr key={e.id} className="hover:bg-slate-800/20">
                  <td className="p-4"><span className={`px-2 py-1 rounded-md text-xs font-black ${e.type === 'IN' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'}`}>{e.type}</span></td>
                  <td className="p-4">{new Date(e.createdAt).toLocaleString()}</td>
                  <td className="p-4 text-slate-300">{e.duration ? `${Math.floor(e.duration / 60)}h ${e.duration % 60}m` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}