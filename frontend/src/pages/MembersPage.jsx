import { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { Users, Plus, Trash2, Shield, Loader, Search, UserPlus, Mail, Phone } from 'lucide-react';
import { Spinner } from '../components/common';
import toast from 'react-hot-toast';
import api from '../services/api';
import CFG from '../config/app';

const ROLES = ['admin', 'treasurer', 'member', 'viewer'];

const ROLE_PERMS = CFG.rolePermissions;

export default function MembersPage() {
  const { currentOrg, canAdmin, canOwner, ROLE_COLORS, ROLE_LABELS } = useOrg();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab: 'existing' = tambah user yang sudah daftar | 'new' = buat user baru
  const [addTab, setAddTab] = useState('existing');
  const [showAdd, setShowAdd] = useState(false);

  const [addForm, setAddForm] = useState({ email: '', role: 'member' });
  const [newForm, setNewForm] = useState({ name: '', email: '', password: '', wa_number: '', role: 'member' });
  const [addLoading, setAddLoading] = useState(false);

  const load = async () => {
    if (!currentOrg) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/org/${currentOrg.id}/members`);
      setMembers(data.data);
    } catch { toast.error('Gagal memuat anggota'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [currentOrg?.id]);

  // Tambah user yang sudah ada (by email)
  const handleAddExisting = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await api.post(`/org/${currentOrg.id}/members`, addForm);
      toast.success('Anggota berhasil ditambahkan');
      setShowAdd(false);
      setAddForm({ email: '', role: 'member' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menambahkan'); }
    finally { setAddLoading(false); }
  };

  // Buat user baru + langsung tambah ke org
  const handleInviteNew = async (e) => {
    e.preventDefault();
    if (newForm.password.length < 6) return toast.error('Password minimal 6 karakter');
    setAddLoading(true);
    try {
      const { data } = await api.post(`/org/${currentOrg.id}/members/invite-new`, newForm);
      toast.success(`Akun ${data.data.name} berhasil dibuat dan ditambahkan!`);
      setShowAdd(false);
      setNewForm({ name: '', email: '', password: '', wa_number: '', role: 'member' });
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal membuat anggota'); }
    finally { setAddLoading(false); }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/org/${currentOrg.id}/members/${userId}`, { role: newRole });
      toast.success('Role diperbarui');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal'); }
  };

  const handleRemove = async (userId, name) => {
    if (!confirm(`Hapus ${name} dari organisasi?`)) return;
    try {
      await api.delete(`/org/${currentOrg.id}/members/${userId}`);
      toast.success('Anggota dihapus');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal'); }
  };

  return (
    <div className="space-y-5 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-gray-900 text-xl">Anggota Organisasi</h2>
          <p className="text-gray-500 text-sm mt-0.5">{members.length} anggota di {currentOrg?.name}</p>
        </div>
        {canAdmin && (
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary">
            <UserPlus size={16} /> Tambah Anggota
          </button>
        )}
      </div>

      {/* Role Legend */}
      <div className="card">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Hierarki & Hak Akses</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {['owner','admin','treasurer','member','viewer'].map(r => (
            <div key={r} className={`rounded-xl p-3 ${ROLE_COLORS[r]} bg-opacity-40`}>
              <p className={`text-xs font-bold mb-1.5 ${ROLE_COLORS[r]}`}>{ROLE_LABELS[r]}</p>
              {ROLE_PERMS[r].map((p, i) => (
                <p key={i} className="text-[11px] text-gray-600 leading-relaxed">• {p}</p>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Add Member Panel */}
      {showAdd && canAdmin && (
        <div className="card border-2 border-blue-200 bg-blue-50/30">
          {/* Tab switcher */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-5 w-fit">
            <button onClick={() => setAddTab('existing')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all
                ${addTab === 'existing' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              <Mail size={12} className="inline mr-1" />Sudah Terdaftar
            </button>
            <button onClick={() => setAddTab('new')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all
                ${addTab === 'new' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              <UserPlus size={12} className="inline mr-1" />Buat Akun Baru
            </button>
          </div>

          {/* Tambah user yang sudah ada */}
          {addTab === 'existing' && (
            <form onSubmit={handleAddExisting} className="space-y-4">
              <p className="text-xs text-gray-500">Masukkan email pengguna yang sudah punya akun OFMS.</p>
              <div className="flex gap-3 flex-wrap">
                <input required type="email" value={addForm.email}
                  onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))}
                  className="input flex-1 min-w-[220px]" placeholder="email@pengguna.com" />
                <select value={addForm.role} onChange={e => setAddForm(f => ({ ...f, role: e.target.value }))} className="input w-40">
                  {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
                <button type="submit" disabled={addLoading} className="btn-primary">
                  {addLoading ? <Spinner size={16} className="text-white" /> : <Plus size={16} />} Tambahkan
                </button>
                <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary">Batal</button>
              </div>
            </form>
          )}

          {/* Buat user baru */}
          {addTab === 'new' && (
            <form onSubmit={handleInviteNew} className="space-y-4">
              <p className="text-xs text-gray-500">Buat akun baru dan langsung tambahkan ke organisasi ini.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nama Lengkap *</label>
                  <input required type="text" className="input" placeholder="Nama anggota"
                    value={newForm.name} onChange={e => setNewForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input required type="email" className="input" placeholder="email@anggota.com"
                    value={newForm.email} onChange={e => setNewForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Password *</label>
                  <input required type="password" className="input" placeholder="Min. 6 karakter"
                    value={newForm.password} onChange={e => setNewForm(f => ({ ...f, password: e.target.value }))} minLength={6} />
                </div>
                <div>
                  <label className="label">No. WhatsApp</label>
                  <input type="tel" className="input" placeholder="628xxxx (opsional)"
                    value={newForm.wa_number} onChange={e => setNewForm(f => ({ ...f, wa_number: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Role</label>
                  <select className="input" value={newForm.role} onChange={e => setNewForm(f => ({ ...f, role: e.target.value }))}>
                    {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={addLoading} className="btn-primary">
                  {addLoading ? <Spinner size={16} className="text-white" /> : <UserPlus size={16} />}
                  {addLoading ? 'Membuat...' : 'Buat & Tambahkan'}
                </button>
                <button type="button" onClick={() => setShowAdd(false)} className="btn-secondary">Batal</button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Members List */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner size={24} className="text-gray-400" /></div>
        ) : members.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Users size={36} className="mx-auto mb-3 opacity-30" />
            <p>Belum ada anggota</p>
          </div>
        ) : (
          <div className="space-y-1">
            {members.map(m => (
              <div key={m.id} className="flex items-center gap-4 py-3 px-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-bold shrink-0">
                  {m.name?.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm">{m.name}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <p className="text-xs text-gray-400">{m.email}</p>
                    {m.wa_number && <p className="text-xs text-green-600">📱 {m.wa_number}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {/* Owner bisa ganti role siapapun kecuali owner lain */}
                  {canOwner && m.role !== 'owner' ? (
                    <select value={m.role} onChange={e => handleRoleChange(m.id, e.target.value)}
                      className={`text-xs px-2.5 py-1.5 rounded-full font-semibold border-0 cursor-pointer ${ROLE_COLORS[m.role]}`}>
                      {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </select>
                  ) : (
                    <span className={`badge ${ROLE_COLORS[m.role]}`}>{ROLE_LABELS[m.role]}</span>
                  )}
                  {canAdmin && m.role !== 'owner' && (
                    <button onClick={() => handleRemove(m.id, m.name)}
                      className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
