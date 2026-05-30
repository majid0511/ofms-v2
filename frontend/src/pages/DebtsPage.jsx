import { useState } from 'react';
import { Plus, Pencil, Trash2, Eye, CreditCard, Search, PlusCircle } from 'lucide-react';
import { Modal, ConfirmDialog, EmptyState, ProgressBar, Spinner, Badge } from '../components/common';
import { formatCurrency, formatDate } from '../utils/format';
import { useDebts } from '../hooks/useApi';
import { useOrg } from '../context/OrgContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import CFG from '../config/app';

const EMPTY_FORM = { creditor_name: '', creditor_contact: '', total_amount: '', due_date: '', description: '' };
const EMPTY_PAY  = { amount: '', paid_at: new Date().toISOString().split('T')[0], note: '' };

export default function DebtsPage() {
  const { canEdit, canAdmin, currentOrg } = useOrg();
  const [filters, setFilters] = useState({ status: '', search: '' });
  const [form, setForm]       = useState(EMPTY_FORM);
  const [payForm, setPayForm] = useState(EMPTY_PAY);
  const [editId, setEditId]   = useState(null);
  const [payId, setPayId]     = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [modalOpen, setModalOpen]   = useState(false);
  const [saving, setSaving]   = useState(false);
  const [paying, setPaying]   = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { debts, loading, load, create, update, remove, addPayment } = useDebts(filters);

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setModalOpen(true); };
  const openEdit   = (d) => {
    setForm({ creditor_name: d.creditor_name, creditor_contact: d.creditor_contact || '',
      total_amount: d.total_amount, due_date: d.due_date?.split('T')[0] || '', description: d.description || '' });
    setEditId(d.id); setModalOpen(true);
  };

  const openDetail = async (id) => {
    try {
      const { data } = await api.get(`/debts/${id}`);
      setDetailData(data.data);
    } catch { toast.error('Gagal memuat detail'); }
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    const result = editId ? await update(editId, form) : await create(form);
    setSaving(false);
    if (result.success) { setModalOpen(false); setForm(EMPTY_FORM); setEditId(null); load(); }
  };

  const handlePayment = async (e) => {
    e.preventDefault(); setPaying(true);
    const result = await addPayment(payId, payForm);
    setPaying(false);
    if (result.success) {
      setPayId(null); setPayForm(EMPTY_PAY);
      if (detailData) openDetail(detailData.id);
      load();
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    const result = await remove(deleteId);
    setDeleting(false);
    if (result.success) { setDeleteId(null); load(); }
  };

  const totalSisa = debts.reduce((s, d) => s + parseFloat(d.remaining_amount || 0), 0);

  if (!currentOrg) return <EmptyState title={CFG.messages.noOrg} />;

  return (
    <div className="space-y-5 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900">Manajemen {CFG.finance.debt}</h2>
          <p className="text-gray-400 text-sm mt-0.5">
            Total sisa: <span className="text-red-600 font-semibold">{formatCurrency(totalSisa)}</span>
          </p>
        </div>
        {canEdit && (
          <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Tambah {CFG.finance.debt}</button>
        )}
      </div>

      {/* Filter */}
      <div className="card !p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9 !py-2 text-xs w-full"
            placeholder={`Cari nama ${CFG.finance.creditor.toLowerCase()}...`}
            value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
        </div>
        <select className="input !py-2 text-xs w-44" value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">Semua Status</option>
          <option value="unpaid">{CFG.finance.unpaid}</option>
          <option value="installment">{CFG.finance.installment}</option>
          <option value="paid">{CFG.finance.paid}</option>
        </select>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={28} className="text-gray-300" /></div>
      ) : debts.length === 0 ? (
        <EmptyState icon={CreditCard} title={`Belum ada ${CFG.finance.debt.toLowerCase()}`} description={`Catat ${CFG.finance.debt.toLowerCase()} organisasi Anda`} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {debts.map(d => {
            const pct = d.total_amount > 0 ? (d.paid_amount / d.total_amount) * 100 : 0;
            const isOverdue = d.due_date && new Date(d.due_date) < new Date() && d.status !== 'paid';
            return (
              <div key={d.id} className="card hover:shadow-card-hover transition-all duration-200">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">{d.creditor_name}</h4>
                    {d.creditor_contact && <p className="text-xs text-gray-400 mt-0.5">{d.creditor_contact}</p>}
                  </div>
                  <Badge status={d.status} />
                </div>
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                    <span>Progress pelunasan</span>
                    <span className="font-semibold">{pct.toFixed(0)}%</span>
                  </div>
                  <ProgressBar value={d.paid_amount} max={d.total_amount} color={d.status === 'paid' ? 'green' : 'red'} />
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-gray-400 mb-1">Total {CFG.finance.debt}</p>
                    <p className="font-semibold font-num text-gray-900">{formatCurrency(d.total_amount, true)}</p>
                  </div>
                  <div className="bg-red-50 rounded-xl p-3">
                    <p className="text-red-400 mb-1">{CFG.finance.remainingDebt}</p>
                    <p className="font-semibold font-num text-red-700">{formatCurrency(d.remaining_amount, true)}</p>
                  </div>
                </div>
                {d.due_date && (
                  <p className={`text-xs mb-3 ${isOverdue ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                    {isOverdue ? '⚠️ ' : ''}{CFG.finance.dueDate}: {formatDate(d.due_date)}
                  </p>
                )}
                <div className="flex gap-2 pt-3 border-t border-gray-100">
                  <button onClick={() => openDetail(d.id)} className="btn-secondary text-xs flex-1 justify-center py-2 !px-2">
                    <Eye size={13} /> {CFG.buttons.detail}
                  </button>
                  {canEdit && d.status !== 'paid' && (
                    <button onClick={() => setPayId(d.id)} className="btn-success text-xs flex-1 justify-center py-2 !px-2">
                      <PlusCircle size={13} /> {CFG.buttons.pay}
                    </button>
                  )}
                  {canEdit && (
                    <button onClick={() => openEdit(d)} className="p-2 rounded-xl hover:bg-blue-50 text-gray-300 hover:text-blue-600 transition-colors">
                      <Pencil size={14} />
                    </button>
                  )}
                  {canAdmin && (
                    <button onClick={() => setDeleteId(d.id)} className="p-2 rounded-xl hover:bg-red-50 text-gray-300 hover:text-red-600 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? `Edit ${CFG.finance.debt}` : `Tambah ${CFG.finance.debt}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Nama {CFG.finance.creditor}</label>
              <input type="text" className="input" placeholder="Nama pemberi hutang"
                value={form.creditor_name} onChange={e => setForm(f => ({ ...f, creditor_name: e.target.value }))} required />
            </div>
            <div>
              <label className="label">Kontak</label>
              <input type="text" className="input" placeholder="Telepon / email"
                value={form.creditor_contact} onChange={e => setForm(f => ({ ...f, creditor_contact: e.target.value }))} />
            </div>
            <div>
              <label className="label">{CFG.finance.dueDate}</label>
              <input type="date" className="input" value={form.due_date}
                onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <label className="label">Total {CFG.finance.debt} ({CFG.finance.currencySymbol})</label>
              <input type="number" className="input font-num" placeholder="0" min="1"
                value={form.total_amount} onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))} required />
            </div>
            <div className="col-span-2">
              <label className="label">{CFG.finance.description}</label>
              <textarea className="input resize-none h-20" value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">{CFG.buttons.cancel}</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Spinner size={15} className="text-white" />}
              {saving ? CFG.buttons.saving : CFG.buttons.save}
            </button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal open={!!payId} onClose={() => setPayId(null)} title="Catat Pembayaran" size="sm">
        <form onSubmit={handlePayment} className="space-y-4">
          <div>
            <label className="label">{CFG.finance.amount} Bayar ({CFG.finance.currencySymbol})</label>
            <input type="number" className="input font-num" placeholder="0" min="1"
              value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} required />
          </div>
          <div>
            <label className="label">{CFG.finance.paymentDate}</label>
            <input type="date" className="input" value={payForm.paid_at}
              onChange={e => setPayForm(f => ({ ...f, paid_at: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Catatan</label>
            <input type="text" className="input" placeholder="Catatan pembayaran..."
              value={payForm.note} onChange={e => setPayForm(f => ({ ...f, note: e.target.value }))} />
          </div>
          <p className="text-xs text-emerald-600 bg-emerald-50 px-3 py-2 rounded-xl">
            📱 Notifikasi WA dikirim otomatis jika sudah dikonfigurasi
          </p>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setPayId(null)} className="btn-secondary">{CFG.buttons.cancel}</button>
            <button type="submit" disabled={paying} className="btn-success">
              {paying && <Spinner size={15} className="text-white" />} Catat Pembayaran
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      {detailData && (
        <Modal open={!!detailData} onClose={() => setDetailData(null)}
          title={`Detail ${CFG.finance.debt} — ${detailData.creditor_name}`} size="lg">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: `Total ${CFG.finance.debt}`,  val: detailData.total_amount,     cls: 'bg-gray-50 text-gray-900' },
                { label: 'Sudah Dibayar',               val: detailData.paid_amount,      cls: 'bg-emerald-50 text-emerald-700' },
                { label: CFG.finance.remainingDebt,     val: detailData.remaining_amount, cls: 'bg-red-50 text-red-700' },
              ].map(s => (
                <div key={s.label} className={`rounded-xl p-4 text-center ${s.cls.split(' ')[0]}`}>
                  <p className="text-xs text-gray-400 mb-1">{s.label}</p>
                  <p className={`font-bold font-num ${s.cls.split(' ')[1]}`}>{formatCurrency(s.val)}</p>
                </div>
              ))}
            </div>
            <h4 className="font-semibold text-gray-700 text-sm">Riwayat Pembayaran</h4>
            {!detailData.payments?.length ? (
              <p className="text-center text-gray-400 text-sm py-8">Belum ada pembayaran</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {detailData.payments.map(p => (
                  <div key={p.id} className="flex items-center justify-between py-2.5 px-4 bg-gray-50 rounded-xl text-sm">
                    <div>
                      <p className="font-medium text-gray-700">{formatDate(p.paid_at)}</p>
                      {p.note && <p className="text-xs text-gray-400">{p.note}</p>}
                      <p className="text-xs text-gray-400">oleh {p.paid_by_name}</p>
                    </div>
                    <span className="font-semibold text-emerald-600 font-num">{formatCurrency(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
            {canEdit && detailData.status !== 'paid' && (
              <button onClick={() => { setDetailData(null); setPayId(detailData.id); }} className="btn-success w-full justify-center">
                <PlusCircle size={16} /> Catat Pembayaran Baru
              </button>
            )}
          </div>
        </Modal>
      )}

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)}
        onConfirm={handleDelete} loading={deleting}
        title={`Hapus ${CFG.finance.debt}`} message={CFG.messages.deleteConfirm} />
    </div>
  );
}
