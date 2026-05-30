import { useState } from 'react';
import { Plus, Pencil, Trash2, Eye, Wallet, Search, PlusCircle } from 'lucide-react';
import { Modal, ConfirmDialog, EmptyState, ProgressBar, Spinner, Badge } from '../components/common';
import { formatCurrency, formatDate } from '../utils/format';
import { useReceivables } from '../hooks/useApi';
import { useOrg } from '../context/OrgContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import CFG from '../config/app';

const EMPTY_FORM = { debtor_name: '', debtor_contact: '', total_amount: '', due_date: '', description: '' };
const EMPTY_PAY  = { amount: '', paid_at: new Date().toISOString().split('T')[0], note: '' };

export default function ReceivablesPage() {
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

  const { receivables, loading, load, create, update, remove, addPayment } = useReceivables(filters);

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setModalOpen(true); };
  const openEdit   = (r) => {
    setForm({ debtor_name: r.debtor_name, debtor_contact: r.debtor_contact || '',
      total_amount: r.total_amount, due_date: r.due_date?.split('T')[0] || '', description: r.description || '' });
    setEditId(r.id); setModalOpen(true);
  };

  const openDetail = async (id) => {
    try {
      const { data } = await api.get(`/receivables/${id}`);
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

  const totalSisa = receivables.reduce((s, r) => s + parseFloat(r.remaining_amount || 0), 0);

  if (!currentOrg) return <EmptyState title={CFG.messages.noOrg} />;

  return (
    <div className="space-y-5 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900">Manajemen {CFG.finance.receivable}</h2>
          <p className="text-gray-400 text-sm mt-0.5">
            Total sisa: <span className="text-blue-600 font-semibold">{formatCurrency(totalSisa)}</span>
          </p>
        </div>
        {canEdit && (
          <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Tambah {CFG.finance.receivable}</button>
        )}
      </div>

      <div className="card !p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9 !py-2 text-xs w-full"
            placeholder={`Cari nama ${CFG.finance.debtor.toLowerCase()}...`}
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

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={28} className="text-gray-300" /></div>
      ) : receivables.length === 0 ? (
        <EmptyState icon={Wallet} title={`Belum ada ${CFG.finance.receivable.toLowerCase()}`}
          description={`Catat ${CFG.finance.receivable.toLowerCase()} organisasi Anda`} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {receivables.map(r => {
            const pct = r.total_amount > 0 ? (r.paid_amount / r.total_amount) * 100 : 0;
            const isOverdue = r.due_date && new Date(r.due_date) < new Date() && r.status !== 'paid';
            return (
              <div key={r.id} className="card hover:shadow-card-hover transition-all duration-200">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">{r.debtor_name}</h4>
                    {r.debtor_contact && <p className="text-xs text-gray-400 mt-0.5">{r.debtor_contact}</p>}
                  </div>
                  <Badge status={r.status} />
                </div>
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                    <span>Progress penerimaan</span>
                    <span className="font-semibold">{pct.toFixed(0)}%</span>
                  </div>
                  <ProgressBar value={r.paid_amount} max={r.total_amount} color={r.status === 'paid' ? 'green' : 'blue'} />
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-gray-400 mb-1">Total {CFG.finance.receivable}</p>
                    <p className="font-semibold font-num text-gray-900">{formatCurrency(r.total_amount, true)}</p>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-3">
                    <p className="text-blue-400 mb-1">{CFG.finance.remainingRecv}</p>
                    <p className="font-semibold font-num text-blue-700">{formatCurrency(r.remaining_amount, true)}</p>
                  </div>
                </div>
                {r.due_date && (
                  <p className={`text-xs mb-3 ${isOverdue ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                    {isOverdue ? '⚠️ ' : ''}{CFG.finance.dueDate}: {formatDate(r.due_date)}
                  </p>
                )}
                <div className="flex gap-2 pt-3 border-t border-gray-100">
                  <button onClick={() => openDetail(r.id)} className="btn-secondary text-xs flex-1 justify-center py-2 !px-2">
                    <Eye size={13} /> {CFG.buttons.detail}
                  </button>
                  {canEdit && r.status !== 'paid' && (
                    <button onClick={() => setPayId(r.id)} className="btn-primary text-xs flex-1 justify-center py-2 !px-2">
                      <PlusCircle size={13} /> Terima
                    </button>
                  )}
                  {canEdit && (
                    <button onClick={() => openEdit(r)} className="p-2 rounded-xl hover:bg-blue-50 text-gray-300 hover:text-blue-600 transition-colors">
                      <Pencil size={14} />
                    </button>
                  )}
                  {canAdmin && (
                    <button onClick={() => setDeleteId(r.id)} className="p-2 rounded-xl hover:bg-red-50 text-gray-300 hover:text-red-600 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? `Edit ${CFG.finance.receivable}` : `Tambah ${CFG.finance.receivable}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Nama {CFG.finance.debtor}</label>
              <input type="text" className="input" required value={form.debtor_name}
                onChange={e => setForm(f => ({ ...f, debtor_name: e.target.value }))} />
            </div>
            <div>
              <label className="label">Kontak</label>
              <input type="text" className="input" value={form.debtor_contact}
                onChange={e => setForm(f => ({ ...f, debtor_contact: e.target.value }))} />
            </div>
            <div>
              <label className="label">{CFG.finance.dueDate}</label>
              <input type="date" className="input" value={form.due_date}
                onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <label className="label">Total {CFG.finance.receivable} ({CFG.finance.currencySymbol})</label>
              <input type="number" className="input font-num" min="1" required value={form.total_amount}
                onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))} />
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

      <Modal open={!!payId} onClose={() => setPayId(null)} title="Catat Penerimaan" size="sm">
        <form onSubmit={handlePayment} className="space-y-4">
          <div>
            <label className="label">{CFG.finance.amount} Diterima ({CFG.finance.currencySymbol})</label>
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
            <input type="text" className="input" value={payForm.note}
              onChange={e => setPayForm(f => ({ ...f, note: e.target.value }))} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setPayId(null)} className="btn-secondary">{CFG.buttons.cancel}</button>
            <button type="submit" disabled={paying} className="btn-primary">
              {paying && <Spinner size={15} className="text-white" />} Catat Penerimaan
            </button>
          </div>
        </form>
      </Modal>

      {detailData && (
        <Modal open={!!detailData} onClose={() => setDetailData(null)}
          title={`Detail ${CFG.finance.receivable} — ${detailData.debtor_name}`} size="lg">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: `Total ${CFG.finance.receivable}`, val: detailData.total_amount, cls: 'bg-gray-50 text-gray-900' },
                { label: 'Sudah Diterima',                  val: detailData.paid_amount,  cls: 'bg-emerald-50 text-emerald-700' },
                { label: CFG.finance.remainingRecv,         val: detailData.remaining_amount, cls: 'bg-blue-50 text-blue-700' },
              ].map(s => (
                <div key={s.label} className={`rounded-xl p-4 text-center ${s.cls.split(' ')[0]}`}>
                  <p className="text-xs text-gray-400 mb-1">{s.label}</p>
                  <p className={`font-bold font-num ${s.cls.split(' ')[1]}`}>{formatCurrency(s.val)}</p>
                </div>
              ))}
            </div>
            <h4 className="font-semibold text-gray-700 text-sm">Riwayat Penerimaan</h4>
            {!detailData.payments?.length ? (
              <p className="text-center text-gray-400 text-sm py-8">Belum ada penerimaan</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {detailData.payments.map(p => (
                  <div key={p.id} className="flex items-center justify-between py-2.5 px-4 bg-gray-50 rounded-xl text-sm">
                    <div>
                      <p className="font-medium text-gray-700">{formatDate(p.paid_at)}</p>
                      {p.note && <p className="text-xs text-gray-400">{p.note}</p>}
                      <p className="text-xs text-gray-400">oleh {p.paid_by_name}</p>
                    </div>
                    <span className="font-semibold text-blue-600 font-num">{formatCurrency(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)}
        onConfirm={handleDelete} loading={deleting}
        title={`Hapus ${CFG.finance.receivable}`} message={CFG.messages.deleteConfirm} />
    </div>
  );
}
