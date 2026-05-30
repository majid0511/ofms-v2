import { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { useBroadcast } from '../hooks/useApi';
import { Send, Users, CheckCircle, XCircle, Clock, MessageSquare, ChevronDown, ChevronUp, AlertCircle, Loader } from 'lucide-react';
import { EmptyState, Spinner } from '../components/common';
import toast from 'react-hot-toast';
import CFG from '../config/app';

const STATUS_MAP = {
  sending: { label: CFG.status.sending, icon: Clock,         color: 'text-amber-500',   bg: 'bg-amber-100 text-amber-700'   },
  done:    { label: CFG.status.done,    icon: CheckCircle,   color: 'text-emerald-500', bg: 'bg-emerald-100 text-emerald-700' },
  failed:  { label: CFG.status.failed,  icon: XCircle,       color: 'text-red-500',     bg: 'bg-red-100 text-red-700'       },
};

function Toggle({ value, onChange }) {
  return (
    <button onClick={() => onChange(!value)} type="button"
      className={`relative w-11 h-6 rounded-full transition-all ${value ? 'bg-emerald-500' : 'bg-gray-200'}`}>
      <div className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : ''}`} />
    </button>
  );
}

export default function BroadcastPage() {
  const { currentOrg, ROLE_COLORS, ROLE_LABELS, canAdmin } = useOrg();
  const { history, recipients, sending, loadingHist, loadingRecip, loadHistory, loadRecipients, send } = useBroadcast();

  const [selected, setSelected] = useState(new Set());
  const [customNumbers, setCustomNumbers] = useState('');
  const [form, setForm]         = useState({ title: '', message: '' });
  const [activeTab, setActiveTab] = useState('anggota');
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => { if (currentOrg) loadRecipients(); }, [currentOrg?.id]);
  useEffect(() => { if (showHistory && currentOrg) loadHistory(); }, [showHistory, currentOrg?.id]);

  if (!currentOrg) return <EmptyState title={CFG.messages.noOrg} />;
  if (!canAdmin)   return <EmptyState title={CFG.messages.noPermission} description="Fitur ini hanya untuk Admin dan Owner" />;

  const toggleSelect = (id) => {
    setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };
  const selectAll  = () => setSelected(new Set(recipients.filter(m => m.wa_number).map(m => m.id)));
  const clearAll   = () => setSelected(new Set());

  const buildRecipients = () => {
    const list = [];
    if (activeTab === 'anggota') {
      recipients.filter(m => selected.has(m.id) && m.wa_number).forEach(m => list.push({ name: m.name, number: m.wa_number }));
    } else {
      customNumbers.split('\n').map(l => l.trim()).filter(Boolean).forEach(n => list.push({ name: 'Kustom', number: n }));
    }
    return list;
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.message.trim()) return toast.error('Isi pesan terlebih dahulu');
    const recips = buildRecipients();
    if (!recips.length) return toast.error('Pilih minimal satu penerima dengan nomor WA');
    const result = await send({ title: form.title || 'Broadcast', message: form.message, recipient_numbers: recips });
    if (result.success) {
      setForm({ title: '', message: '' }); setSelected(new Set()); setCustomNumbers('');
      setShowHistory(true); setTimeout(() => loadHistory(), 3000);
    }
  };

  const recips = buildRecipients();
  const withWA  = recipients.filter(m => m.wa_number);
  const noWA    = recipients.filter(m => !m.wa_number);

  return (
    <div className="space-y-5 fade-in">
      <div>
        <h2 className="font-display font-bold text-xl text-gray-900 flex items-center gap-2">
          <MessageSquare size={22} className="text-green-500" /> {CFG.menu.broadcast}
        </h2>
        <p className="text-gray-400 text-sm mt-0.5">Kirim pesan massal ke anggota via WhatsApp</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Form */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Isi Pesan</h3>
            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <label className="label">Judul (opsional)</label>
                <input type="text" className="input" placeholder="cth. Pengumuman Rapat Bulanan"
                  value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div>
                <label className="label">Pesan *</label>
                <textarea className="input resize-none h-36"
                  placeholder={"Tulis pesan di sini...\n\n*teks* untuk tebal di WhatsApp"}
                  value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} required />
                <p className="text-xs text-gray-400 mt-1">{form.message.length} karakter</p>
              </div>

              {/* Preview */}
              {form.message && (
                <div className="bg-[#dcf8c6] rounded-xl p-4 border border-green-200">
                  <p className="text-xs font-semibold text-green-700 mb-2">Preview pesan WA:</p>
                  <div className="bg-white rounded-xl p-3 text-xs text-gray-700 whitespace-pre-wrap font-mono shadow-sm">
                    {CFG.wa.broadcastHeader(currentOrg.name)}{'\n'}
                    {CFG.wa.divider}{'\n'}
                    {form.message}{'\n'}
                    {CFG.wa.divider}{'\n'}
                    _{new Date().toLocaleString('id-ID')}_
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className={`text-sm ${recips.length ? 'text-emerald-600 font-semibold' : 'text-red-400'}`}>
                  {recips.length ? `✓ ${recips.length} penerima` : 'Belum ada penerima'}
                </span>
                <button type="submit" disabled={sending || !recips.length} className="btn-success">
                  {sending ? <Spinner size={16} className="text-white" /> : <Send size={16} />}
                  {sending ? CFG.buttons.sending : CFG.buttons.send}
                </button>
              </div>
            </form>
          </div>

          {/* History */}
          <div className="card">
            <button onClick={() => setShowHistory(!showHistory)} className="flex items-center justify-between w-full">
              <h3 className="font-semibold text-gray-900">Riwayat Broadcast</h3>
              {showHistory ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
            </button>
            {showHistory && (
              <div className="mt-4 space-y-3">
                {loadingHist ? (
                  <div className="flex justify-center py-8"><Spinner size={20} className="text-gray-300" /></div>
                ) : history.length === 0 ? (
                  <p className="text-center text-gray-400 text-sm py-8">Belum ada broadcast</p>
                ) : history.map(b => {
                  const s = STATUS_MAP[b.status] || STATUS_MAP.done;
                  const Icon = s.icon;
                  return (
                    <div key={b.id} className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                      <Icon size={18} className={`shrink-0 mt-0.5 ${s.color}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-gray-900 text-sm">{b.title}</p>
                          <span className={`badge ${s.bg} shrink-0`}>{s.label}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{b.message}</p>
                        <div className="flex gap-4 mt-2 text-xs text-gray-400">
                          <span className="text-emerald-600">✓ {b.total_sent} terkirim</span>
                          {b.total_fail > 0 && <span className="text-red-500">✗ {b.total_fail} gagal</span>}
                          <span>{new Date(b.sent_at).toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Penerima */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-3">Penerima</h3>
            <div className="flex bg-gray-100 rounded-xl p-1 mb-4">
              {[{ key: 'anggota', label: 'Dari Anggota' }, { key: 'custom', label: 'Nomor Kustom' }].map(t => (
                <button key={t.key} type="button" onClick={() => setActiveTab(t.key)}
                  className={`flex-1 text-xs font-semibold py-2 rounded-lg transition-all
                    ${activeTab === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'anggota' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-400">{withWA.length} punya nomor WA</span>
                  <div className="flex gap-3">
                    <button type="button" onClick={selectAll} className="text-xs text-blue-600 hover:underline">Pilih semua</button>
                    <button type="button" onClick={clearAll} className="text-xs text-gray-400 hover:underline">Reset</button>
                  </div>
                </div>
                {loadingRecip ? (
                  <div className="flex justify-center py-8"><Spinner size={20} className="text-gray-300" /></div>
                ) : (
                  <>
                    <div className="space-y-1 max-h-72 overflow-y-auto">
                      {recipients.map(m => (
                        <div key={m.id} onClick={() => m.wa_number && toggleSelect(m.id)}
                          className={`flex items-center gap-3 p-2.5 rounded-xl transition-colors
                            ${m.wa_number ? 'cursor-pointer hover:bg-gray-50' : 'opacity-40 cursor-not-allowed'}
                            ${selected.has(m.id) ? 'bg-emerald-50 ring-1 ring-emerald-200' : ''}`}>
                          <div className={`w-4 h-4 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors
                            ${selected.has(m.id) ? 'bg-emerald-500 border-emerald-500' : 'border-gray-300'}`}>
                            {selected.has(m.id) && <CheckCircle size={12} className="text-white" strokeWidth={3} />}
                          </div>
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {m.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-gray-800 truncate">{m.name}</p>
                            <p className="text-[10px] text-gray-400">{m.wa_number || 'Nomor WA belum diisi'}</p>
                          </div>
                          <span className={`badge ${ROLE_COLORS[m.role]} !text-[9px] !px-1.5 !py-0`}>{ROLE_LABELS[m.role]}</span>
                        </div>
                      ))}
                    </div>
                    {noWA.length > 0 && (
                      <div className="mt-3 p-3 bg-amber-50 rounded-xl flex gap-2">
                        <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-700">{noWA.length} anggota belum isi nomor WA di profil mereka.</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === 'custom' && (
              <div>
                <label className="label">Nomor WA Tujuan</label>
                <textarea className="input resize-none h-40 font-mono text-xs"
                  placeholder={"628123456789\n628987654321\n\nSatu nomor per baris"}
                  value={customNumbers} onChange={e => setCustomNumbers(e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">
                  {customNumbers.split('\n').map(l => l.trim()).filter(Boolean).length} nomor
                </p>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="card bg-green-50 border border-green-100">
            <h4 className="font-semibold text-green-800 text-sm mb-3 flex items-center gap-2">
              <Users size={15} /> Ringkasan
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-green-700">Total penerima</span>
                <span className="font-bold text-green-900">{recips.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-700">Estimasi waktu</span>
                <span className="font-semibold text-green-800">~{Math.max(1, Math.ceil(recips.length * 2 / 60))} menit</span>
              </div>
              <p className="text-xs text-green-600 border-t border-green-200 pt-2">{CFG.wa.delayInfo}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
