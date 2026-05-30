import { useState } from 'react';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';
import { Modal, ConfirmDialog, EmptyState, Spinner } from '../components/common';
import { useCategories } from '../hooks/useApi';
import { useOrg } from '../context/OrgContext';
import CFG from '../config/app';

const COLORS = ['#10b981','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316','#6366f1','#6b7280'];
const EMPTY_FORM = { name: '', type: 'income', color: '#10b981', icon: 'tag', description: '' };

export default function CategoriesPage() {
  const { canEdit, canAdmin, currentOrg } = useOrg();
  const [filter, setFilter]     = useState('');
  const [form, setForm]         = useState(EMPTY_FORM);
  const [editId, setEditId]     = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId]   = useState(null);
  const [saving, setSaving]       = useState(false);
  const [deleting, setDeleting]   = useState(false);

  const { categories, loading, refetch, create, update, remove } = useCategories(filter);

  const openEdit = (c) => {
    setForm({ name: c.name, type: c.type, color: c.color, icon: c.icon || 'tag', description: c.description || '' });
    setEditId(c.id); setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    const result = editId ? await update(editId, form) : await create(form);
    setSaving(false);
    if (result.success) { setModalOpen(false); setForm(EMPTY_FORM); setEditId(null); refetch(); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    const result = await remove(deleteId);
    setDeleting(false);
    if (result.success) { setDeleteId(null); refetch(); }
  };

  const income  = categories.filter(c => c.type === 'income');
  const expense = categories.filter(c => c.type === 'expense');

  if (!currentOrg) return <EmptyState title={CFG.messages.noOrg} />;

  const CategoryGroup = ({ title, items, barColor }) => (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-2 h-6 rounded-full ${barColor}`} />
        <h3 className="font-display font-bold text-gray-800 text-sm">{title}</h3>
        <span className="text-xs text-gray-400">({items.length})</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map(c => (
          <div key={c.id} className="card !p-4 flex items-center gap-3 hover:shadow-card-hover transition-shadow">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: c.color + '22', border: `1.5px solid ${c.color}44` }}>
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: c.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-800 text-sm truncate">{c.name}</p>
              {c.description && <p className="text-xs text-gray-400 truncate">{c.description}</p>}
            </div>
            {canEdit && (
              <div className="flex gap-1 shrink-0">
                <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-300 hover:text-blue-600 transition-colors">
                  <Pencil size={13} />
                </button>
                {canAdmin && (
                  <button onClick={() => setDeleteId(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-600 transition-colors">
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-xs text-gray-400 col-span-3 py-4">Belum ada kategori</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900">{CFG.finance.category} Transaksi</h2>
          <p className="text-gray-400 text-sm mt-0.5">{categories.length} kategori terdaftar</p>
        </div>
        <div className="flex gap-3">
          <select className="input !py-2 text-xs w-36" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">Semua Jenis</option>
            <option value="income">{CFG.finance.income}</option>
            <option value="expense">{CFG.finance.expense}</option>
          </select>
          {canEdit && (
            <button onClick={() => { setForm(EMPTY_FORM); setEditId(null); setModalOpen(true); }} className="btn-primary">
              <Plus size={16} /> Tambah {CFG.finance.category}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={28} className="text-gray-300" /></div>
      ) : categories.length === 0 ? (
        <EmptyState icon={Tag} title={`Belum ada ${CFG.finance.category.toLowerCase()}`}
          description="Buat kategori untuk mengorganisir transaksi" />
      ) : (
        <div className="space-y-8">
          {(!filter || filter === 'income')  && <CategoryGroup title={`${CFG.finance.category} ${CFG.finance.income}`}  items={income}  barColor="bg-emerald-500" />}
          {(!filter || filter === 'expense') && <CategoryGroup title={`${CFG.finance.category} ${CFG.finance.expense}`} items={expense} barColor="bg-red-500" />}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title={editId ? `Edit ${CFG.finance.category}` : `Tambah ${CFG.finance.category}`} size="sm">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Nama {CFG.finance.category}</label>
            <input type="text" className="input" required value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <label className="label">Jenis</label>
            <select className="input" value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              <option value="income">{CFG.finance.income}</option>
              <option value="expense">{CFG.finance.expense}</option>
            </select>
          </div>
          <div>
            <label className="label">Warna</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(color => (
                <button key={color} type="button" onClick={() => setForm(f => ({ ...f, color }))}
                  className={`w-8 h-8 rounded-lg transition-all ${form.color === color ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: color }} />
              ))}
              <input type="color" className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Deskripsi (opsional)</label>
            <input type="text" className="input" value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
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

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)}
        onConfirm={handleDelete} loading={deleting}
        title={`Hapus ${CFG.finance.category}`}
        message="Kategori tidak dapat dihapus jika masih memiliki transaksi. Lanjutkan?" />
    </div>
  );
}
