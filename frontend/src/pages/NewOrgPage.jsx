import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrg } from '../context/OrgContext';
import { Building2, ArrowRight, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import CFG from '../config/app';

export default function NewOrgPage() {
  const [form, setForm] = useState({ name: '', description: '', currency: 'IDR' });
  const [loading, setLoading] = useState(false);
  const { refreshOrgs, switchOrg } = useOrg();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/organizations', form);
      await refreshOrgs();
      toast.success(`Organisasi "${form.name}" berhasil dibuat!`);
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal membuat organisasi');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <Building2 size={20} className="text-blue-600" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">Buat Organisasi Baru</h2>
            <p className="text-gray-500 text-sm">Anda otomatis menjadi Pemilik (Owner)</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Nama Organisasi *</label>
            <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
              className="input" placeholder="cth. Himpunan Mahasiswa Teknik" />
          </div>
          <div>
            <label className="label">Deskripsi</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})}
              className="input resize-none" rows={3} placeholder="Deskripsi singkat organisasi..." />
          </div>
          <div>
            <label className="label">Mata Uang</label>
            <select value={form.currency} onChange={e => setForm({...form, currency: e.target.value})} className="input">
              {CFG.currencies.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">Batal</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? <Loader size={16} className="animate-spin" /> : <><span>Buat Organisasi</span><ArrowRight size={16} /></>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
