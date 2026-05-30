import { useState } from 'react';
import { FileText, Plus, Trash2, Download, Eye, Pencil, Search, X, Loader } from 'lucide-react';
import { Modal, ConfirmDialog, EmptyState, Pagination, Spinner } from '../components/common';
import { formatCurrency, formatDate } from '../utils/format';
import { useInvoices } from '../hooks/useApi';
import { useOrg } from '../context/OrgContext';
import toast from 'react-hot-toast';
import api from '../services/api';
import CFG from '../config/app';

const STATUS_STYLES = {
  draft:     { label: CFG.status.draft,      cls: 'bg-gray-100 text-gray-600'      },
  sent:      { label: CFG.status.sent,       cls: 'bg-blue-100 text-blue-700'      },
  paid:      { label: CFG.status.paid,       cls: 'bg-emerald-100 text-emerald-700'},
  cancelled: { label: CFG.status.cancelled,  cls: 'bg-red-100 text-red-600'        },
};

const EMPTY_ITEM = { description: '', qty: 1, unit_price: '' };
const EMPTY_FORM = {
  client_name: '', client_email: '', client_address: '', client_phone: '',
  issue_date: new Date().toISOString().split('T')[0], due_date: '',
  notes: '', status: 'draft', items: [{ ...EMPTY_ITEM }],
};

export default function InvoicePage() {
  const { currentOrg, canEdit, canAdmin } = useOrg();
  const [filters, setFilters]   = useState({ status: '', search: '' });
  const [form, setForm]         = useState(EMPTY_FORM);
  const [editId, setEditId]     = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [deleteId, setDeleteId]   = useState(null);
  const [saving, setSaving]       = useState(false);
  const [deleting, setDeleting]   = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const { invoices, loading, pagination, load, create, update, remove, downloadPDF } = useInvoices(filters);

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setModalOpen(true); };
  const openEdit   = async (id) => {
    const { data } = await api.get(`/org/${currentOrg.id}/invoices/${id}`);
    const inv = data.data;
    setForm({
      client_name: inv.client_name, client_email: inv.client_email || '',
      client_address: inv.client_address || '', client_phone: inv.client_phone || '',
      issue_date: inv.issue_date?.split('T')[0] || '', due_date: inv.due_date?.split('T')[0] || '',
      notes: inv.notes || '', status: inv.status,
      items: inv.items.map(i => ({ description: i.description, qty: i.qty, unit_price: i.unit_price })),
    });
    setEditId(id); setModalOpen(true);
  };

  const openDetail = async (id) => {
    const { data } = await api.get(`/org/${currentOrg.id}/invoices/${id}`);
    setDetailModal(data.data);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.items.some(i => !i.description || !i.unit_price))
      return toast.error('Lengkapi semua item invoice');
    setSaving(true);
    const result = editId ? await update(editId, form) : await create(form);
    setSaving(false);
    if (result.success) { setModalOpen(false); load(); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    const result = await remove(deleteId);
    setDeleting(false);
    if (result.success) { setDeleteId(null); load(); }
  };

  const handleDownload = async (inv) => {
    setDownloadingId(inv.id);
    try { await downloadPDF(inv); toast.success('PDF berhasil diunduh'); }
    catch { toast.error('Gagal unduh PDF'); }
    finally { setDownloadingId(null); }
  };

  // Item helpers
  const addItem    = () => setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i, field, val) => setForm(f => ({
    ...f, items: f.items.map((item, idx) => idx === i ? { ...item, [field]: val } : item),
  }));
  const getTotal = () => form.items.reduce((s, i) => s + (parseFloat(i.qty) || 0) * (parseFloat(i.unit_price) || 0), 0);

  if (!currentOrg) return <EmptyState title={CFG.messages.noOrg} />;

  return (
    <div className="space-y-5 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900 flex items-center gap-2">
            <FileText size={22} className="text-blue-600" /> {CFG.menu.invoices}
          </h2>
          <p className="text-gray-400 text-sm mt-0.5">{pagination.total} invoice</p>
        </div>
        {canEdit && <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Buat {CFG.menu.invoices}</button>}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total',           val: pagination.total,                                          color: 'text-gray-900'    },
          { label: CFG.status.draft,  val: invoices.filter(i => i.status === 'draft').length,         color: 'text-gray-500'    },
          { label: CFG.status.sent,   val: invoices.filter(i => i.status === 'sent').length,          color: 'text-blue-600'    },
          { label: CFG.status.paid,   val: invoices.filter(i => i.status === 'paid').length,          color: 'text-emerald-600' },
        ].map(s => (
          <div key={s.label} className="card !p-4 text-center">
            <p className={`text-2xl font-bold font-num ${s.color}`}>{s.val}</p>
            <p className="text-xs text-gray-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="card !p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9 !py-2 text-xs w-full" placeholder="Cari klien / nomor invoice..."
            value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
        </div>
        <select className="input !py-2 text-xs w-40" value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">Semua Status</option>
          {Object.entries(STATUS_STYLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['No. Invoice','Klien','Tanggal','Jatuh Tempo','Total','Status',''].map(h => (
                  <th key={h} className={`px-4 py-4 font-semibold text-gray-400 text-xs uppercase text-left`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={7} className="py-16 text-center"><Spinner size={24} className="mx-auto text-gray-300" /></td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={7}><EmptyState icon={FileText} title="Belum ada invoice" /></td></tr>
              ) : invoices.map(inv => {
                const s = STATUS_STYLES[inv.status] || STATUS_STYLES.draft;
                const isOverdue = inv.due_date && new Date(inv.due_date) < new Date() && inv.status === 'sent';
                return (
                  <tr key={inv.id} className="table-row-hover">
                    <td className="px-4 py-4"><span className="font-mono text-xs font-semibold text-blue-600">{inv.invoice_number}</span></td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-gray-900 text-sm">{inv.client_name}</p>
                      {inv.client_email && <p className="text-xs text-gray-400">{inv.client_email}</p>}
                    </td>
                    <td className="px-4 py-4 text-xs text-gray-400">{formatDate(inv.issue_date)}</td>
                    <td className="px-4 py-4 text-xs">
                      {inv.due_date
                        ? <span className={isOverdue ? 'text-red-500 font-semibold' : 'text-gray-400'}>{isOverdue ? '⚠️ ' : ''}{formatDate(inv.due_date)}</span>
                        : <span className="text-gray-200">—</span>}
                    </td>
                    <td className="px-4 py-4 font-semibold font-num text-gray-900 text-sm">{formatCurrency(inv.total_amount, true)}</td>
                    <td className="px-4 py-4"><span className={`badge ${s.cls}`}>{s.label}</span></td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => openDetail(inv.id)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-300 hover:text-gray-700"><Eye size={14} /></button>
                        <button onClick={() => handleDownload(inv)} disabled={downloadingId === inv.id} className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-300 hover:text-blue-600">
                          {downloadingId === inv.id ? <Loader size={14} className="animate-spin" /> : <Download size={14} />}
                        </button>
                        {canEdit && <button onClick={() => openEdit(inv.id)} className="p-1.5 rounded-lg hover:bg-amber-50 text-gray-300 hover:text-amber-600"><Pencil size={14} /></button>}
                        {canAdmin && <button onClick={() => setDeleteId(inv.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-600"><Trash2 size={14} /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-gray-100">
          <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={load} />
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title={editId ? `Edit ${CFG.menu.invoices}` : `Buat ${CFG.menu.invoices} Baru`} size="xl">
        <form onSubmit={handleSave} className="space-y-5">
          {/* Klien */}
          <div>
            <h4 className="font-semibold text-gray-700 text-sm mb-3">Informasi Klien</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Nama Klien *</label>
                <input type="text" className="input" required value={form.client_name}
                  onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))} />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" className="input" value={form.client_email}
                  onChange={e => setForm(f => ({ ...f, client_email: e.target.value }))} />
              </div>
              <div>
                <label className="label">Telepon</label>
                <input type="text" className="input" value={form.client_phone}
                  onChange={e => setForm(f => ({ ...f, client_phone: e.target.value }))} />
              </div>
              <div className="col-span-2">
                <label className="label">Alamat</label>
                <textarea className="input resize-none h-16" value={form.client_address}
                  onChange={e => setForm(f => ({ ...f, client_address: e.target.value }))} />
              </div>
            </div>
          </div>

          {/* Tanggal & Status */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Tanggal Invoice *</label>
              <input type="date" className="input" required value={form.issue_date}
                onChange={e => setForm(f => ({ ...f, issue_date: e.target.value }))} />
            </div>
            <div>
              <label className="label">{CFG.finance.dueDate}</label>
              <input type="date" className="input" value={form.due_date}
                onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status}
                onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {Object.entries(STATUS_STYLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-700 text-sm">Item / Layanan</h4>
              <button type="button" onClick={addItem} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                <Plus size={12} /> Tambah Item
              </button>
            </div>
            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-400 px-2 mb-1">
              <span className="col-span-5">Deskripsi</span>
              <span className="col-span-2 text-right">Qty</span>
              <span className="col-span-3 text-right">Harga</span>
              <span className="col-span-1 text-right">Sub</span>
              <span className="col-span-1" />
            </div>
            {form.items.map((item, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-xl p-2 mb-2">
                <input type="text" className="input col-span-5 !py-2 text-xs" placeholder="Nama layanan"
                  value={item.description} onChange={e => updateItem(i, 'description', e.target.value)} required />
                <input type="number" className="input col-span-2 !py-2 text-xs text-right font-num" placeholder="1"
                  min="0.01" step="0.01" value={item.qty} onChange={e => updateItem(i, 'qty', e.target.value)} required />
                <input type="number" className="input col-span-3 !py-2 text-xs text-right font-num" placeholder="0"
                  min="0" value={item.unit_price} onChange={e => updateItem(i, 'unit_price', e.target.value)} required />
                <span className="col-span-1 text-xs text-right font-semibold font-num text-gray-700">
                  {formatCurrency((parseFloat(item.qty)||0)*(parseFloat(item.unit_price)||0), true)}
                </span>
                <button type="button" onClick={() => removeItem(i)} disabled={form.items.length === 1}
                  className="col-span-1 p-1 text-gray-300 hover:text-red-500 disabled:opacity-20 flex justify-center">
                  <X size={14} />
                </button>
              </div>
            ))}
            <div className="flex justify-end mt-2">
              <div className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold font-num">
                Total: {formatCurrency(getTotal())}
              </div>
            </div>
          </div>

          <div>
            <label className="label">Catatan</label>
            <textarea className="input resize-none h-16" placeholder="Syarat & ketentuan, instruksi pembayaran..."
              value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>

          <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">{CFG.buttons.cancel}</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Spinner size={15} className="text-white" />}
              {saving ? CFG.buttons.saving : editId ? CFG.buttons.update : CFG.buttons.create}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      {detailModal && (
        <Modal open={!!detailModal} onClose={() => setDetailModal(null)}
          title={`Invoice ${detailModal.invoice_number}`} size="lg">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-gray-900 text-lg">{detailModal.client_name}</h4>
                {detailModal.client_email && <p className="text-sm text-gray-400">{detailModal.client_email}</p>}
              </div>
              <span className={`badge ${STATUS_STYLES[detailModal.status]?.cls}`}>{STATUS_STYLES[detailModal.status]?.label}</span>
            </div>
            <div className="bg-gray-50 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-100">
                  <th className="text-left p-3 font-semibold text-gray-500 text-xs">Item</th>
                  <th className="text-right p-3 font-semibold text-gray-500 text-xs">Qty</th>
                  <th className="text-right p-3 font-semibold text-gray-500 text-xs">Harga</th>
                  <th className="text-right p-3 font-semibold text-gray-500 text-xs">Subtotal</th>
                </tr></thead>
                <tbody>
                  {detailModal.items?.map((item, i) => (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="p-3 text-gray-700">{item.description}</td>
                      <td className="p-3 text-right font-num text-gray-500">{item.qty}</td>
                      <td className="p-3 text-right font-num text-gray-500">{formatCurrency(item.unit_price)}</td>
                      <td className="p-3 text-right font-num font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="border-t-2 border-gray-200 bg-blue-600">
                  <td colSpan={3} className="p-3 text-right font-bold text-white text-sm">TOTAL</td>
                  <td className="p-3 text-right font-bold text-white font-num">{formatCurrency(detailModal.total_amount)}</td>
                </tr></tfoot>
              </table>
            </div>
            {detailModal.notes && <p className="text-sm text-gray-500 italic">{detailModal.notes}</p>}
            <div className="flex justify-end">
              <button onClick={() => handleDownload(detailModal)} className="btn-primary">
                <Download size={16} /> {CFG.buttons.download} PDF
              </button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)}
        onConfirm={handleDelete} loading={deleting}
        title={`Hapus ${CFG.menu.invoices}`} message={CFG.messages.deleteConfirm} />
    </div>
  );
}
