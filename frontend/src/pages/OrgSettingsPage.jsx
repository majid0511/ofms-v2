import { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Settings, Save, Trash2, AlertTriangle, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import CFG from '../config/app';

export default function OrgSettingsPage() {
  const { currentOrg, refreshOrgs, switchOrg, canOwner } = useOrg();
  const [form, setForm] = useState({ name: '', description: '', currency: 'IDR' });
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (currentOrg) setForm({ name: currentOrg.name, description: currentOrg.description || '', currency: currentOrg.currency });
  }, [currentOrg?.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put(`/org/${currentOrg.id}`, form);
      await refreshOrgs();
      toast.success('Pengaturan disimpan');
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan'); }
    finally { setLoading(false); }
  };

  const handleDelete = async () => {
    if (!confirm(`Hapus organisasi "${currentOrg.name}"? Semua data akan dihapus permanen.`)) return;
    if (!confirm('Konfirmasi sekali lagi: ini tidak bisa dibatalkan!')) return;
    setDeleting(true);
    try {
      await api.delete(`/org/${currentOrg.id}`);
      switchOrg(null);
      await refreshOrgs();
      toast.success('Organisasi dihapus');
      navigate('/');
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal'); }
    finally { setDeleting(false); }
  };

  if (!currentOrg) return <div className="card text-center text-gray-400 py-12">Pilih organisasi terlebih dahulu</div>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-bold text-gray-900 text-xl">Pengaturan Organisasi</h2>
        <p className="text-gray-500 text-sm mt-0.5">{currentOrg.name}</p>
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Settings size={18} /> Informasi Dasar</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Nama Organisasi *</label>
            <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input" />
          </div>
          <div>
            <label className="label">Deskripsi</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="input resize-none" rows={3} />
          </div>
          <div>
            <label className="label">Mata Uang</label>
            <select value={form.currency} onChange={e => setForm({...form, currency: e.target.value})} className="input">
              {CFG.currencies.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <Loader size={16} className="animate-spin" /> : <><Save size={16} /> Simpan Perubahan</>}
          </button>
        </form>
      </div>

      {canOwner && (
        <div className="card border-2 border-red-100">
          <h3 className="font-semibold text-red-600 mb-2 flex items-center gap-2"><AlertTriangle size={18} /> Zona Berbahaya</h3>
          <p className="text-sm text-gray-500 mb-4">Menghapus organisasi akan menghapus semua data (transaksi, hutang, piutang) secara permanen.</p>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? <Loader size={16} className="animate-spin" /> : <><Trash2 size={16} /> Hapus Organisasi</>}
          </button>
        </div>
      )}
    </div>
  );
}
