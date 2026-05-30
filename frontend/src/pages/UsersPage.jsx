// src/pages/UsersPage.jsx

import { useState, useEffect } from 'react';
import { Plus, Pencil, Users, Shield, UserCheck, UserX } from 'lucide-react';
import { Modal, LoadingPage, EmptyState, Badge, Spinner } from '../components/common';
import { formatDate } from '../utils/format';
import api from '../services/api';
import toast from 'react-hot-toast';

const EMPTY_FORM = { name: '', email: '', password: '', role: 'member' };
const EDIT_FORM = { name: '', role: 'member', is_active: 1 };

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editForm, setEditForm] = useState(EDIT_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data.data);
    } catch { toast.error('Gagal memuat data pengguna'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openEdit = (u) => {
    setEditForm({ name: u.name, role: u.role, is_active: u.is_active });
    setEditModal(u);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/auth/register', form);
      toast.success('Pengguna berhasil dibuat');
      setCreateModal(false);
      setForm(EMPTY_FORM);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal membuat pengguna'); }
    finally { setSaving(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/users/${editModal.id}`, editForm);
      toast.success('Pengguna diperbarui');
      setEditModal(null);
      load();
    } catch { toast.error('Gagal memperbarui'); }
    finally { setSaving(false); }
  };

  const roleStats = {
    admin: users.filter(u => u.role === 'admin').length,
    treasurer: users.filter(u => u.role === 'treasurer').length,
    member: users.filter(u => u.role === 'member').length,
    active: users.filter(u => u.is_active).length,
  };

  return (
    <div className="space-y-5 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900">Manajemen Pengguna</h2>
          <p className="text-gray-400 text-sm mt-0.5">{users.length} pengguna terdaftar</p>
        </div>
        <button onClick={() => setCreateModal(true)} className="btn-primary">
          <Plus size={16} /> Tambah Pengguna
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Pengguna', value: users.length, icon: Users, color: 'text-blue-600 bg-blue-100' },
          { label: 'Admin', value: roleStats.admin, icon: Shield, color: 'text-purple-600 bg-purple-100' },
          { label: 'Bendahara', value: roleStats.treasurer, icon: UserCheck, color: 'text-amber-600 bg-amber-100' },
          { label: 'Aktif', value: roleStats.active, icon: UserCheck, color: 'text-emerald-600 bg-emerald-100' },
        ].map((s, i) => (
          <div key={i} className="card flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}>
              <s.icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-display font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-6 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Pengguna</th>
                <th className="text-left px-4 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Role</th>
                <th className="text-left px-4 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Bergabung</th>
                <th className="text-right px-6 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={5} className="py-16 text-center"><Spinner size={24} className="mx-auto text-gray-400" /></td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={5}><EmptyState icon={Users} title="Tidak ada pengguna" /></td></tr>
              ) : users.map(u => (
                <tr key={u.id} className="table-row-hover">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm bg-gradient-to-br ${
                        u.role === 'admin' ? 'from-purple-500 to-purple-700' :
                        u.role === 'treasurer' ? 'from-amber-400 to-amber-600' :
                        'from-blue-400 to-blue-600'
                      }`}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4"><Badge status={u.role} /></td>
                  <td className="px-4 py-4">
                    <span className={u.is_active ? 'badge-green' : 'badge-red'}>
                      {u.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-xs text-gray-400">{formatDate(u.created_at)}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openEdit(u)} className="p-2 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors">
                      <Pencil size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Tambah Pengguna Baru">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Nama Lengkap</label>
            <input type="text" className="input" placeholder="Nama pengguna" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" className="input" placeholder="email@organisasi.com" value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Password</label>
            <input type="password" className="input" placeholder="Min. 8 karakter" value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={6} />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
              <option value="member">Anggota</option>
              <option value="treasurer">Bendahara</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setCreateModal(false)} className="btn-secondary">Batal</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Spinner size={16} className="text-white" /> : null}
              {saving ? 'Membuat...' : 'Buat Pengguna'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal open={!!editModal} onClose={() => setEditModal(null)} title={`Edit Pengguna — ${editModal?.name}`} size="sm">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="label">Nama Lengkap</label>
            <input type="text" className="input" value={editForm.name}
              onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}>
              <option value="member">Anggota</option>
              <option value="treasurer">Bendahara</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={editForm.is_active}
              onChange={e => setEditForm(f => ({ ...f, is_active: Number(e.target.value) }))}>
              <option value={1}>Aktif</option>
              <option value={0}>Nonaktif</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setEditModal(null)} className="btn-secondary">Batal</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Spinner size={16} className="text-white" /> : null}
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
