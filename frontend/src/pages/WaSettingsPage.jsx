import { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { useWaSettings } from '../hooks/useApi';
import { MessageCircle, Save, Send, Trash2, CheckCircle, XCircle, AlertCircle, ChevronDown, ChevronUp, ExternalLink, Bell, Clock, Users, ArrowUpDown, CreditCard, Wallet, Shield, Loader } from 'lucide-react';
import { EmptyState, Spinner } from '../components/common';
import toast from 'react-hot-toast';
import CFG from '../config/app';

const GATEWAYS = [
  { value: 'fonnte',    label: 'Fonnte',          url: 'https://fonnte.com',       desc: 'Gateway WA lokal Indonesia paling populer' },
  { value: 'wablas',   label: 'Wablas',           url: 'https://wablas.com',       desc: 'Gateway WA enterprise Indonesia' },
  { value: 'whacenter',label: 'WhaCenter',        url: 'https://whacenter.com',    desc: 'WhaCenter multi-device gateway' },
  { value: 'custom',   label: 'Custom Endpoint',  url: null,                       desc: 'REST API gateway kustom' },
];

const NOTIF_TYPES = [
  { key: 'notif_transaction',   icon: ArrowUpDown, label: 'Transaksi Baru',       desc: 'Notif saat ada transaksi pemasukan/pengeluaran baru', color: 'text-blue-600 bg-blue-50' },
  { key: 'notif_debt_payment',  icon: CreditCard,  label: 'Pembayaran Hutang',    desc: 'Notif saat ada cicilan/pelunasan hutang',              color: 'text-red-600 bg-red-50'   },
  { key: 'notif_recv_payment',  icon: Wallet,      label: 'Pembayaran Piutang',   desc: 'Notif saat ada cicilan/pelunasan piutang',             color: 'text-emerald-600 bg-emerald-50' },
  { key: 'notif_member_join',   icon: Users,       label: 'Anggota Baru',         desc: 'Notif saat ada anggota baru bergabung',               color: 'text-purple-600 bg-purple-50' },
  { key: 'notif_due_reminder',  icon: Clock,       label: 'Reminder Jatuh Tempo', desc: 'Pengingat otomatis H-3, H-1, dan H (pukul 08.00)',    color: 'text-amber-600 bg-amber-50'   },
  { key: 'notif_role_change',   icon: Shield,      label: 'Perubahan Role',       desc: 'Notif saat role anggota diubah',                      color: 'text-slate-600 bg-slate-50'   },
];

function Toggle({ value, onChange }) {
  return (
    <button type="button" onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-all ${value ? 'bg-emerald-500' : 'bg-gray-200'}`}>
      <div className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : ''}`} />
    </button>
  );
}

const DEFAULT_SETTINGS = {
  api_key: '', sender_number: '', gateway_type: 'fonnte', custom_endpoint: '',
  notif_transaction: true, notif_debt_payment: true, notif_recv_payment: true,
  notif_member_join: true, notif_due_reminder: true, notif_role_change: false,
  recipient_numbers: '', notify_actor: false, is_active: false,
};

export default function WaSettingsPage() {
  const { currentOrg, canAdmin } = useOrg();
  const { settings, logs, loading, save, testSend, loadLogs, clearLogs } = useWaSettings();
  const [form, setForm]           = useState(DEFAULT_SETTINGS);
  const [testNumber, setTestNumber] = useState('');
  const [saving, setSaving]       = useState(false);
  const [testing, setTesting]     = useState(false);
  const [showLogs, setShowLogs]   = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (settings) setForm(prev => ({ ...prev, ...settings, api_key: settings.api_key_masked || '' }));
  }, [settings]);

  useEffect(() => { if (showLogs && currentOrg) loadLogs(); }, [showLogs, currentOrg?.id]);

  if (!currentOrg) return <EmptyState title={CFG.messages.noOrg} />;
  if (!canAdmin)   return <EmptyState title={CFG.messages.noPermission} />;

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    await save(form); setSaving(false);
  };

  const handleTest = async () => {
    if (!testNumber) return toast.error('Masukkan nomor WA untuk tes');
    setTesting(true);
    await testSend(testNumber); setTesting(false);
  };

  const f = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  return (
    <div className="max-w-3xl space-y-6 fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900 flex items-center gap-2">
            <MessageCircle size={22} className="text-green-500" /> {CFG.menu.waSettings}
          </h2>
          <p className="text-gray-400 text-sm mt-1">Kirim notifikasi otomatis ke WhatsApp saat ada aktivitas penting</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold
          ${form.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
          <div className={`w-2 h-2 rounded-full ${form.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
          {form.is_active ? CFG.status.active : CFG.status.inactive}
        </div>
      </div>

      {/* Panduan */}
      <div className="card border border-blue-100 bg-blue-50/40">
        <button onClick={() => setShowGuide(!showGuide)} className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 font-semibold text-blue-800 text-sm">
            <AlertCircle size={16} /> Panduan Setup
          </div>
          {showGuide ? <ChevronUp size={16} className="text-blue-400" /> : <ChevronDown size={16} className="text-blue-400" />}
        </button>
        {showGuide && (
          <ol className="mt-4 space-y-2 list-decimal list-inside text-sm text-blue-700">
            <li>Daftar di <a href="https://fonnte.com" target="_blank" rel="noreferrer" className="underline font-semibold">Fonnte.com</a> (disarankan)</li>
            <li>Hubungkan nomor WhatsApp ke akun gateway (scan QR code)</li>
            <li>Salin <strong>API Token</strong> dari dashboard gateway</li>
            <li>Isi API Key, pilih Gateway, isi Nomor Penerima, klik Simpan</li>
            <li>Uji coba dengan tombol <strong>Kirim Tes</strong></li>
          </ol>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Gateway Config */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Konfigurasi Gateway</h3>
          <div className="space-y-4">
            <div>
              <label className="label">{CFG.wa.gatewayLabel}</label>
              <div className="grid grid-cols-2 gap-2">
                {GATEWAYS.map(g => (
                  <button key={g.value} type="button" onClick={() => f('gateway_type', g.value)}
                    className={`text-left px-3 py-2.5 rounded-xl border-2 transition-all text-sm
                      ${form.gateway_type === g.value ? 'border-blue-500 bg-blue-50 text-blue-800' : 'border-gray-200 hover:border-gray-300 text-gray-700'}`}>
                    <div className="font-semibold">{g.label}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{g.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">{CFG.wa.apiKeyLabel} *</label>
                <input type="password" className="input font-mono text-sm"
                  placeholder="Paste API key dari dashboard gateway"
                  value={form.api_key} onChange={e => f('api_key', e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">Kosongkan untuk mempertahankan key lama</p>
              </div>
              <div>
                <label className="label">{CFG.wa.senderLabel} (opsional)</label>
                <input type="text" className="input" placeholder="628123456789"
                  value={form.sender_number} onChange={e => f('sender_number', e.target.value)} />
              </div>
            </div>
            {form.gateway_type === 'custom' && (
              <div>
                <label className="label">Custom Endpoint URL</label>
                <input type="url" className="input" placeholder="https://your-gateway.com/api/send"
                  value={form.custom_endpoint} onChange={e => f('custom_endpoint', e.target.value)} />
              </div>
            )}
            <div>
              <label className="label">{CFG.wa.recipientLabel}</label>
              <textarea className="input resize-none h-20"
                placeholder={"6281234567890, 6287654321098\nSatu nomor per baris atau pisahkan koma"}
                value={form.recipient_numbers} onChange={e => f('recipient_numbers', e.target.value)} />
              <p className="text-xs text-gray-400 mt-1">Format: 628xxxxx (awali 62, bukan 0). Bisa lebih dari satu nomor.</p>
            </div>
            <div className="flex items-center justify-between py-3 border-t border-gray-100">
              <div>
                <p className="text-sm font-medium text-gray-800">Kirim juga ke pembuat aksi</p>
                <p className="text-xs text-gray-400">Notif dikirim ke user yang melakukan aksi (jika nomor WA di profil diisi)</p>
              </div>
              <Toggle value={!!form.notify_actor} onChange={v => f('notify_actor', v)} />
            </div>
          </div>
        </div>

        {/* Notif Types */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Bell size={16} className="text-amber-500" /> Jenis Notifikasi</h3>
          <div className="space-y-1">
            {NOTIF_TYPES.map(({ key, icon: Icon, label, desc, color }) => (
              <div key={key} className="flex items-center justify-between py-3 px-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}><Icon size={16} /></div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{label}</p>
                    <p className="text-xs text-gray-400">{desc}</p>
                  </div>
                </div>
                <Toggle value={!!form[key]} onChange={v => f(key, v)} />
              </div>
            ))}
          </div>
        </div>

        {/* Aktifkan */}
        <div className="card border-2 border-dashed border-gray-200">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="font-semibold text-gray-900">{CFG.wa.activateLabel}</p>
              <p className="text-xs text-gray-400 mt-0.5">Matikan untuk menghentikan semua notifikasi sementara</p>
            </div>
            <Toggle value={!!form.is_active} onChange={v => f('is_active', v)} />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
            {saving ? <Spinner size={16} className="text-white" /> : <Save size={16} />}
            {saving ? CFG.buttons.saving : CFG.buttons.save + ' Pengaturan'}
          </button>
        </div>
      </form>

      {/* Test */}
      <div className="card bg-green-50 border border-green-200">
        <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2"><Send size={16} /> {CFG.wa.testButtonLabel}</h3>
        <div className="flex gap-3">
          <input type="text" className="input flex-1 bg-white border-green-300"
            placeholder="628123456789 (nomor tujuan tes)"
            value={testNumber} onChange={e => setTestNumber(e.target.value)} />
          <button onClick={handleTest} disabled={testing} className="btn-success shrink-0">
            {testing ? <Spinner size={16} className="text-white" /> : <Send size={16} />}
            {testing ? 'Mengirim...' : 'Kirim Tes'}
          </button>
        </div>
      </div>

      {/* Log */}
      <div className="card">
        <button onClick={() => setShowLogs(!showLogs)} className="flex items-center justify-between w-full">
          <h3 className="font-semibold text-gray-900">Log Pengiriman WA</h3>
          <div className="flex items-center gap-2">
            {logs.length > 0 && (
              <button onClick={e => { e.stopPropagation(); clearLogs(); }}
                className="text-xs text-red-500 flex items-center gap-1">
                <Trash2 size={12} /> Hapus Log
              </button>
            )}
            {showLogs ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
          </div>
        </button>
        {showLogs && (
          <div className="mt-4 space-y-2">
            {logs.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8">Belum ada log</p>
            ) : logs.map(log => (
              <div key={log.id} className="flex items-start gap-3 py-2.5 px-3 rounded-xl hover:bg-gray-50">
                {log.status === 'sent'
                  ? <CheckCircle size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                  : <XCircle size={16} className="text-red-500 shrink-0 mt-0.5" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-gray-700">{log.event_type}</span>
                    <span className="text-xs text-gray-400">→ {log.recipients}</span>
                    <span className={`badge ${log.status === 'sent' ? 'badge-green' : 'badge-red'}`}>{log.status}</span>
                  </div>
                  {log.error_message && <p className="text-xs text-red-500 mt-1">{log.error_message}</p>}
                  <p className="text-xs text-gray-400 mt-0.5">{new Date(log.created_at).toLocaleString('id-ID')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
