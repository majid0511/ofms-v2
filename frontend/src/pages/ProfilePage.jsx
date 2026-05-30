import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useOrg } from '../context/OrgContext';
import { Lock, Save, Phone, User } from 'lucide-react';
import { Spinner } from '../components/common';
import api from '../services/api';
import CFG from '../config/app';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { orgRole, orgs, ROLE_COLORS, ROLE_LABELS, canEdit, canAdmin, canOwner } = useOrg();

  const [profileForm, setProfileForm] = useState({ name: user?.name || '', wa_number: user?.wa_number || '' });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault(); setSavingProfile(true);
    try {
      await api.put('/auth/profile', profileForm);
      await refreshUser();
      toast.success('Profil diperbarui');
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan'); }
    finally { setSavingProfile(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) return toast.error('Password baru tidak cocok');
    if (pwForm.new_password.length < 6) return toast.error('Password minimal 6 karakter');
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', { current_password: pwForm.current_password, new_password: pwForm.new_password });
      toast.success('Password berhasil diubah');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Gagal mengubah password'); }
    finally { setSavingPw(false); }
  };

  const permissions = [
    { label: 'Lihat data keuangan', ok: true },
    { label: 'Input transaksi baru', ok: canEdit },
    { label: 'Edit & hapus transaksi', ok: canEdit },
    { label: 'Kelola hutang & piutang', ok: canEdit },
    { label: 'Kelola kategori', ok: canEdit },
    { label: 'Manajemen anggota', ok: canAdmin },
    { label: 'Pengaturan organisasi', ok: canAdmin },
    { label: 'Notifikasi WhatsApp', ok: canAdmin },
    { label: 'Hapus organisasi', ok: canOwner },
    { label: 'Audit log', ok: canAdmin },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6 fade-in">
      {/* Avatar & Info */}
      <div className="card">
        <div className="flex items-center gap-5 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-700 flex items-center justify-center text-white font-bold text-2xl shadow-lg">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="font-bold text-xl text-gray-900">{user?.name}</h3>
            <p className="text-gray-500 text-sm">{user?.email}</p>
            {orgRole && (
              <span className={`badge mt-1.5 ${ROLE_COLORS[orgRole]}`}>{ROLE_LABELS[orgRole]}</span>
            )}
            {user?.is_super_admin && (
              <span className="badge bg-purple-100 text-purple-800 ml-1.5">Super Admin</span>
            )}
          </div>
        </div>
        {/* Orgs list */}
        {orgs.length > 0 && (
          <div className="border-t border-gray-100 pt-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Organisasi Saya ({orgs.length})</p>
            <div className="flex flex-wrap gap-2">
              {orgs.map(o => (
                <span key={o.id} className="flex items-center gap-1.5 text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full">
                  <span className="font-semibold">{o.name}</span>
                  <span className={`badge ${ROLE_COLORS[o.role]} !px-1.5 !py-0 !text-[10px]`}>{ROLE_LABELS[o.role]}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Profile */}
      <div className="card">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center">
            <User size={17} className="text-blue-600" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Informasi Profil</h3>
            <p className="text-xs text-gray-400">Perbarui nama dan nomor WhatsApp</p>
          </div>
        </div>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="label">Nama Lengkap</label>
            <input type="text" className="input" value={profileForm.name}
              onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Nomor WhatsApp (untuk notifikasi)</label>
            <div className="relative">
              <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="tel" className="input pl-9" placeholder="628123456789"
                value={profileForm.wa_number}
                onChange={e => setProfileForm(f => ({ ...f, wa_number: e.target.value }))} />
            </div>
            <p className="text-xs text-gray-400 mt-1">Format: 628xxxxxxx — digunakan jika admin mengaktifkan "Kirim ke pembuat aksi" di pengaturan WA</p>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? <Spinner size={16} className="text-white" /> : <Save size={16} />}
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="card">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center">
            <Lock size={17} className="text-amber-600" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Ubah Password</h3>
            <p className="text-xs text-gray-400">Gunakan password yang kuat dan unik</p>
          </div>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4">
          {[
            { key: 'current_password', label: 'Password Saat Ini', placeholder: 'Password lama' },
            { key: 'new_password', label: 'Password Baru', placeholder: 'Min. 6 karakter' },
            { key: 'confirm_password', label: 'Konfirmasi Password Baru', placeholder: 'Ulangi password baru' },
          ].map(f => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              <input type="password" className="input" placeholder={f.placeholder}
                value={pwForm[f.key]} onChange={e => setPwForm(p => ({ ...p, [f.key]: e.target.value }))} required minLength={f.key !== 'current_password' ? 6 : 1} />
              {f.key === 'confirm_password' && pwForm.confirm_password && pwForm.new_password !== pwForm.confirm_password && (
                <p className="text-xs text-red-500 mt-1">Password tidak cocok</p>
              )}
            </div>
          ))}
          <div className="flex justify-end pt-1">
            <button type="submit" disabled={savingPw} className="btn-primary">
              {savingPw ? <Spinner size={16} className="text-white" /> : <Save size={16} />}
              {savingPw ? 'Menyimpan...' : 'Ubah Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Permissions */}
      {orgRole && (
        <div className="card bg-blue-50/60 border border-blue-100">
          <h4 className="font-semibold text-blue-900 text-sm mb-3">Hak Akses di Organisasi Ini</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {permissions.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-xs py-1">
                <span className="text-blue-800">{p.label}</span>
                <span className={`badge ${p.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'}`}>
                  {p.ok ? '✓' : '✗'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
