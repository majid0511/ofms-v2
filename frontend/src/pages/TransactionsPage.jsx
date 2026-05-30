import { useState } from 'react';
import { Plus, Search, Pencil, Trash2, TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import { Modal, ConfirmDialog, EmptyState, Pagination, Spinner } from '../components/common';
import { formatCurrency, formatShortDate } from '../utils/format';
import { useTransactions, useCategories } from '../hooks/useApi';
import { useOrg } from '../context/OrgContext';
import CFG from '../config/app';

const EMPTY_FORM = {
  category_id: '', type: 'income', amount: '', description: '',
  reference_no: '', transaction_date: new Date().toISOString().split('T')[0],
};

export default function TransactionsPage() {
  const { canEdit, currentOrg } = useOrg();
  const [filters, setFilters]   = useState({ type: '', category_id: '', search: '', start_date: '', end_date: '' });
  const [form, setForm]         = useState(EMPTY_FORM);
  const [editId, setEditId]     = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId]   = useState(null);
  const [saving, setSaving]       = useState(false);
  const [deleting, setDeleting]   = useState(false);

  const { transactions, loading, pagination, load, create, update, remove } = useTransactions(filters);
  const { categories } = useCategories();

  const openCreate = () => { setForm(EMPTY_FORM); setEditId(null); setModalOpen(true); };
  const openEdit   = (t) => {
    setForm({
      category_id: t.category_id, type: t.type, amount: t.amount,
      description: t.description || '', reference_no: t.reference_no || '',
      transaction_date: t.transaction_date?.split('T')[0] || t.transaction_date,
    });
    setEditId(t.id); setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    const result = editId
      ? await update(editId, form)
      : await create(form);
    setSaving(false);
    if (result.success) { setModalOpen(false); load(pagination.page); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    const result = await remove(deleteId);
    setDeleting(false);
    if (result.success) { setDeleteId(null); load(pagination.page); }
  };

  const filteredCats = categories.filter(c => !form.type || c.type === form.type);

  if (!currentOrg) return (
    <EmptyState title={CFG.messages.noOrg} description="Pilih atau buat organisasi terlebih dahulu" />
  );

  return (
    <div className="space-y-5 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900">{CFG.menu.transactions}</h2>
          <p className="text-gray-400 text-sm mt-0.5">{pagination.total} total transaksi</p>
        </div>
        {canEdit && (
          <button onClick={openCreate} className="btn-primary">
            <Plus size={16} /> {CFG.buttons.add} Transaksi
          </button>
        )}
      </div>

      {/* Filter */}
      <div className="card !p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="relative col-span-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9 !py-2 text-xs"
              placeholder="Cari keterangan / referensi..."
              value={filters.search}
              onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
          </div>
          <select className="input !py-2 text-xs" value={filters.type}
            onChange={e => setFilters(f => ({ ...f, type: e.target.value, category_id: '' }))}>
            <option value="">Semua Jenis</option>
            <option value="income">{CFG.finance.income}</option>
            <option value="expense">{CFG.finance.expense}</option>
          </select>
          <select className="input !py-2 text-xs" value={filters.category_id}
            onChange={e => setFilters(f => ({ ...f, category_id: e.target.value }))}>
            <option value="">Semua {CFG.finance.category}</option>
            {categories.filter(c => !filters.type || c.type === filters.type).map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input type="date" className="input !py-2 text-xs" value={filters.start_date}
            onChange={e => setFilters(f => ({ ...f, start_date: e.target.value }))} />
          <input type="date" className="input !py-2 text-xs" value={filters.end_date}
            onChange={e => setFilters(f => ({ ...f, end_date: e.target.value }))} />
        </div>
      </div>

      {/* Table */}
      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Tanggal','Jenis','Kategori','Keterangan','Jumlah', canEdit && 'Aksi'].filter(Boolean).map(h => (
                  <th key={h} className={`px-4 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wide ${h === 'Jumlah' || h === 'Aksi' ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={canEdit ? 6 : 5} className="py-16 text-center">
                  <Spinner size={24} className="mx-auto text-gray-300" />
                </td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={canEdit ? 6 : 5}>
                  <EmptyState icon={TrendingUp} title={CFG.dashboard.noTxTitle} description={CFG.dashboard.noTxDesc} />
                </td></tr>
              ) : transactions.map(t => (
                <tr key={t.id} className="table-row-hover">
                  <td className="px-4 py-4 text-gray-500 text-xs whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Calendar size={13} className="text-gray-300" />
                      {formatShortDate(t.transaction_date)}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className={t.type === 'income' ? 'badge-green' : 'badge-red'}>
                      {t.type === 'income' ? CFG.finance.income : CFG.finance.expense}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      {t.category_color && (
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t.category_color }} />
                      )}
                      <span className="text-gray-700 text-xs">{t.category_name || '-'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-gray-500 text-xs max-w-[200px] truncate">
                    {t.description || '-'}
                    {t.reference_no && <span className="ml-1 text-gray-300">#{t.reference_no}</span>}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className={`font-semibold font-num text-sm ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-300 hover:text-blue-600 transition-colors"><Pencil size={14} /></button>
                        <button onClick={() => setDeleteId(t.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-600 transition-colors"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-gray-100">
          <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={load} />
        </div>
      </div>

      {/* Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title={editId ? 'Edit Transaksi' : 'Tambah Transaksi'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Jenis</label>
              <select className="input" value={form.type}
                onChange={e => setForm(f => ({ ...f, type: e.target.value, category_id: '' }))} required>
                <option value="income">{CFG.finance.income}</option>
                <option value="expense">{CFG.finance.expense}</option>
              </select>
            </div>
            <div>
              <label className="label">{CFG.finance.category}</label>
              <select className="input" value={form.category_id}
                onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} required>
                <option value="">Pilih kategori</option>
                {filteredCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{CFG.finance.amount} ({CFG.finance.currencySymbol})</label>
              <input type="number" className="input font-num" placeholder="0" min="1"
                value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required />
            </div>
            <div>
              <label className="label">Tanggal</label>
              <input type="date" className="input" value={form.transaction_date}
                onChange={e => setForm(f => ({ ...f, transaction_date: e.target.value }))} required />
            </div>
          </div>
          <div>
            <label className="label">{CFG.finance.description}</label>
            <input type="text" className="input" placeholder="Deskripsi transaksi..."
              value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label className="label">{CFG.finance.referenceNo} (opsional)</label>
            <input type="text" className="input" placeholder="INV-001..."
              value={form.reference_no} onChange={e => setForm(f => ({ ...f, reference_no: e.target.value }))} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">{CFG.buttons.cancel}</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Spinner size={15} className="text-white" />}
              {saving ? CFG.buttons.saving : editId ? CFG.buttons.update : CFG.buttons.save}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)}
        onConfirm={handleDelete} loading={deleting}
        title="Hapus Transaksi" message={CFG.messages.deleteConfirm} />
    </div>
  );
}
