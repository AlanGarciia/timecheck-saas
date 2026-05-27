import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';

type TabType = 'login' | 'regAdmin' | 'regEmployee';

export default function Login() {
  const [activeTab, setActiveTab] = useState<TabType>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  
  const [message, setMessage] = useState({ text: '', isError: false });
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: '', isError: false });

    try {
      if (activeTab === 'login') {
        const res = await api.post('/auth/login', { email, password });
        if (res.data.success) {
          setUser(res.data.user);
          if (res.data.user.role === 'ADMIN') navigate('/admin');
          else navigate('/dashboard');
        }
      } 
      
      else if (activeTab === 'regAdmin') {
        const res = await api.post('/auth/register-admin', { email, password, companyName });
        if (res.data.success) {
          setMessage({ 
            text: `¡Empresa registrada! Guarda el código para tus empleados: ${res.data.companyCode}`, 
            isError: false 
          });
          setActiveTab('login');
        }
      } 
      
      else if (activeTab === 'regEmployee') {
        const res = await api.post('/auth/register-employee', { email, password, companyCode });
        if (res.data.success) {
          setMessage({ text: 'Registro completado. ¡Ya puedes iniciar sesión!', isError: false });
          setActiveTab('login');
        }
      }
    } catch (err: any) {
      setMessage({ 
        text: err.response?.data?.message || 'Ocurrió un error inesperado.', 
        isError: true 
      });
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-2xl w-full max-w-lg text-white">
        
        <div className="text-center mb-6">
          <h2 className="text-4xl font-black bg-linear-to-r from-blue-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent tracking-tight">TIMECHECK SAAS</h2>
          <p className="text-xs text-slate-400 mt-1">Gestión horaria multi-empresa integrada</p>
        </div>

        {/* Pestañas de Navegación del Formulario */}
        <div className="flex bg-slate-950/60 p-1 rounded-xl mb-6 border border-slate-800/60">
          <button onClick={() => { setActiveTab('login'); setMessage({text:'', isError:false}); }} className={`flex-1 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'login' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>Entrar</button>
          <button onClick={() => { setActiveTab('regAdmin'); setMessage({text:'', isError:false}); }} className={`flex-1 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'regAdmin' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>Crear Empresa</button>
          <button onClick={() => { setActiveTab('regEmployee'); setMessage({text:'', isError:false}); }} className={`flex-1 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'regEmployee' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>Unirse Equipo</button>
        </div>

        {/* Alertas informativas */}
        {message.text && (
          <div className={`p-4 rounded-xl mb-5 text-sm font-semibold border text-center ${message.isError ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'}`}>
            {message.text}
          </div>
        )}

        {/* Formulario Unificado Dinámico */}
        <form onSubmit={handleAction} className="space-y-4">
          {activeTab === 'regAdmin' && (
            <div>
              <label className="block text-xs font-bold tracking-wider uppercase text-slate-400">Nombre de tu Organización / Empresa</label>
              <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required className="mt-2 w-full p-3 bg-slate-950/40 border border-slate-800 rounded-xl focus:outline-hidden focus:border-blue-500 transition text-sm" placeholder="Ej: Acme Corp" />
            </div>
          )}

          {activeTab === 'regEmployee' && (
            <div>
              <label className="block text-xs font-bold tracking-wider uppercase text-slate-400">Código del Canal de Empresa</label>
              <input type="text" value={companyCode} onChange={(e) => setCompanyCode(e.target.value)} required className="mt-2 w-full p-3 bg-slate-950/40 border border-slate-800 rounded-xl focus:outline-hidden focus:border-blue-500 transition text-sm tracking-widest font-mono text-center" placeholder="ACME-12345" />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold tracking-wider uppercase text-slate-400">Correo Electrónico</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-2 w-full p-3 bg-slate-950/40 border border-slate-800 rounded-xl focus:outline-hidden focus:border-blue-500 transition text-sm" placeholder="correo@empresa.com" />
          </div>

          <div>
            <label className="block text-xs font-bold tracking-wider uppercase text-slate-400">Contraseña de Seguridad</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-2 w-full p-3 bg-slate-950/40 border border-slate-800 rounded-xl focus:outline-hidden focus:border-blue-500 transition text-sm" placeholder="••••••••" />
          </div>

          <button type="submit" className="w-full bg-linear-to-r from-blue-600 to-indigo-500 text-white p-3.5 rounded-xl font-bold shadow-lg shadow-blue-900/40 hover:opacity-95 transition cursor-pointer text-sm mt-2">
            {activeTab === 'login' && 'Iniciar Sesión'}
            {activeTab === 'regAdmin' && 'Dar de Alta Empresa & Admin'}
            {activeTab === 'regEmployee' && 'Vincularse y Crear Cuenta'}
          </button>
        </form>

      </div>
    </div>
  );
}