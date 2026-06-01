import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';

interface AdminEntry {
  id: string;
  type: 'IN' | 'OUT';
  createdAt: string;
  device: string | null;
  user?: { email: string };
}

export default function AdminPanel() {
  const [entries, setEntries] = useState<AdminEntry[]>([]);
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/entries/admin')
      .then((res) => setEntries(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          logout();
          navigate('/login');
        } else {
          navigate('/dashboard');
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6">
      <header className="max-w-6xl mx-auto flex justify-between items-center bg-slate-800 p-5 rounded-2xl mb-8 border border-blue-500/20 shadow-xl shadow-blue-950/20">
        <div>
          <h1 className="text-xl font-black text-blue-400 flex items-center gap-2">🛡️ Panel de Supervisión Global</h1>
          <p className="text-xs text-slate-400">Auditoría en tiempo real de todos los empleados</p>
        </div>
        <button onClick={() => navigate('/dashboard')} className="bg-slate-700 text-slate-200 px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-600 transition cursor-pointer">Volver al Panel</button>
      </header>

      <main className="max-w-6xl mx-auto bg-slate-800/30 border border-slate-700/50 rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm text-slate-400">
          <thead className="bg-slate-800 text-slate-200 text-xs uppercase font-bold">
            <tr>
              <th className="p-4">Colaborador</th>
              <th className="p-4">Acción</th>
              <th className="p-4">Registro Temporal</th>
              <th className="p-4">Dispositivo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-slate-800/20">
                <td className="p-4 font-semibold text-slate-200">{e.user?.email}</td>
                <td className="p-4"><span className={`px-2 py-1 rounded-md text-xs font-black ${e.type === 'IN' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'}`}>{e.type}</span></td>
                <td className="p-4">{new Date(e.createdAt).toLocaleString()}</td>
                <td className="p-4 text-xs max-w-xs truncate text-slate-500">{e.device}</td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-slate-500">No hay fichajes de la plantilla todavía.</td></tr>
            )}
          </tbody>
        </table>
      </main>
    </div>
  );
}