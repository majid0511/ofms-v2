import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Globe, ArrowRight, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import CFG from '../config/app';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error('Password tidak cocok');
    setLoading(true);
    try {
      await api.post('/auth/register', { name: form.name, email: form.email, password: form.password });
      toast.success('Akun berhasil dibuat! Silakan login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registrasi gagal');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#060d1f] p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-xl flex items-center justify-center">
            <Globe size={18} />
          </div>
          <span className="text-white font-bold">OFMS v2</span>
        </div>

        <h1 className="text-2xl font-bold text-white mb-1">Buat Akun</h1>
        <p className="text-slate-400 text-sm mb-8">Daftar dan mulai kelola keuangan organisasi Anda</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { key: 'name', label: CFG.auth.nameLabel, type: 'text', placeholder: 'John Doe' },
            { key: 'email', label: CFG.auth.emailLabel, type: 'email', placeholder: 'nama@email.com' },
            { key: 'password', label: 'Password', type: 'password', placeholder: '••••••••' },
            { key: 'confirm', label: CFG.auth.confirmPassLabel, type: 'password', placeholder: '••••••••' },
          ].map(f => (
            <div key={f.key}>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">{f.label}</label>
              <input type={f.type} required value={form[f.key]} onChange={e => setForm({...form, [f.key]: e.target.value})}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                placeholder={f.placeholder}
              />
            </div>
          ))}

          <button type="submit" disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-900/40 disabled:opacity-60"
          >
            {loading ? <Loader size={16} className="animate-spin" /> : <><span>Daftar</span><ArrowRight size={16} /></>}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-blue-400 hover:text-blue-300 font-semibold">Masuk</Link>
        </p>
      </div>
    </div>
  );
}
