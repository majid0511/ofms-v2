import { useState, useEffect } from 'react';
import { Search, RefreshCw, Trash2, Shield, Eye } from 'lucide-react';
import { EmptyState, Pagination, Modal, ConfirmDialog, Spinner } from '../components/common';
import { useAuditLog } from '../hooks/useApi';
import { useOrg } from '../context/OrgContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import CFG from '../config/app';

const ACTION_MAP = {
  CREATE:              { label: 'Buat',        cls: 'bg-emerald-100 text-emerald-700' },
  UPDATE:              { label: 'Ubah',        cls: 'bg-blue-100 text-blue-700'       },
  DELETE:              { label: 'Hapus',       cls: 'bg-red-100 text-red-700'         },
  LOGIN:               { label: 'Login',       cls: 'bg-purple-100 text-purple-700'   },
  PAYMENT:             { label: 'Bayar',       cls: 'bg-amber-100 text-amber-700'     },
  ADD_MEMBER:          { label: 'Tambah Anggota', cls: 'bg-teal-100 text-teal-700'   },
  REMOVE_MEMBER:       { label: 'Hapus Anggota', cls: 'bg-orange-100 text-orange-700'},
  UPDATE_ROLE:         { label: 'Ubah Role',   cls: 'bg-indigo-100 text-indigo-700'  },
  TRANSFER_OWNERSHIP:  { label: 'Transfer',    cls: 'bg-pink-100 text-pink-700'      },
};

const MODULE_MAP = {
  auth:          { label: 'Auth',          icon: '🔐' },
  transactions:  { label: 'Transaksi',     icon: '💰' },
  debts:         { label: CFG.finance.debt,       icon: '💳' },
  receivables:   { label: CFG.finance.receivable, icon: '🏦' },
  categories:    { label: CFG.finance.category,   icon: '🏷️' },
  members:       { label: 'Anggota',       icon: '👥' },
  organizations: { label: 'Organisasi',    icon: '🏢' },
};

export default function AuditLogPage() {
  const { currentOrg, canAdmin, canOwner } = useOrg();
  const [filters, setFilters] = useState({ module: '', action: '' });
  const [detailLog, setDetailLog]   = useState(null);
  const [clearModal, setClearModal] = useState(false);
  const [clearing, setClearing]     = useState(false);

  const { logs, loading, pagination, load, clear } = useAuditLog(filters);

  const loadDetail = async (id) => {
    try {
      const { data } = await api.get(`/audit-logs/${id}`);
      setDetailLog(data.data);
    } catch { toast.error('Gagal memuat detail'); }
  };

  const handleClear = async () => {
    setClearing(true);
    const result = await clear();
    setClearing(false);
    if (result.success) setClearModal(false);
  };

  if (!currentOrg) return <EmptyState title={CFG.messages.noOrg} />;
  if (!canAdmin)   return <EmptyState title={CFG.messages.noPermission} description="Fitur ini hanya untuk Admin dan Owner" />;

  return (
    <div className="space-y-5 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900 flex items-center gap-2">
            <Shield size={20} className="text-blue-500" /> {CFG.menu.auditLog}
          </h2>
          <p className="text-gray-400 text-sm mt-0.5">{pagination.total} log aktivitas</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => load(1)} className="btn-secondary !py-2 text-xs">
            <RefreshCw size={14} /> Refresh
          </button>
          {canOwner && (
            <button onClick={() => setClearModal(true)} className="btn-danger !py-2 text-xs">
              <Trash2 size={14} /> Hapus Log Lama
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card !p-4 flex flex-wrap gap-3">
        <select className="input !py-2 text-xs w-40" value={filters.module}
          onChange={e => setFilters(f => ({ ...f, module: e.target.value }))}>
          <option value="">Semua Modul</option>
          {Object.entries(MODULE_MAP).map(([k, v]) => (
            <option key={k} value={k}>{v.icon} {v.label}</option>
          ))}
        </select>
        <select className="input !py-2 text-xs w-40" value={filters.action}
          onChange={e => setFilters(f => ({ ...f, action: e.target.value }))}>
          <option value="">Semua Aksi</option>
          {Object.entries(ACTION_MAP).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Waktu','Pengguna','Aksi','Modul','Deskripsi','IP',''].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-semibold text-gray-400 text-xs uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={7} className="py-16 text-center"><Spinner size={24} className="mx-auto text-gray-300" /></td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={7}><EmptyState icon={Shield} title="Belum ada audit log" description="Aktivitas pengguna akan tercatat di sini" /></td></tr>
              ) : logs.map(log => {
                const action = ACTION_MAP[log.action] || { label: log.action, cls: 'bg-gray-100 text-gray-600' };
                const mod    = MODULE_MAP[log.module]  || { label: log.module, icon: '📋' };
                return (
                  <tr key={log.id} className="table-row-hover">
                    <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-4 py-3">
                      {log.user_name ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-navy flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {log.user_name.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-xs font-medium text-gray-700 whitespace-nowrap">{log.user_name}</span>
                        </div>
                      ) : <span className="text-xs text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${action.cls}`}>{action.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs text-gray-600">
                        <span>{mod.icon}</span><span>{mod.label}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 max-w-[200px] truncate">{log.description || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-300 font-mono whitespace-nowrap">{log.ip_address || '—'}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => loadDetail(log.id)} className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-300 hover:text-blue-600 transition-colors">
                        <Eye size={14} />
                      </button>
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

      {/* Detail Modal */}
      <Modal open={!!detailLog} onClose={() => setDetailLog(null)} title="Detail Audit Log" size="lg">
        {detailLog && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['ID',         `#${detailLog.id}`],
                ['Waktu',      new Date(detailLog.created_at).toLocaleString('id-ID')],
                ['Pengguna',   detailLog.user_name || '—'],
                ['Aksi',       ACTION_MAP[detailLog.action]?.label || detailLog.action],
                ['Modul',      MODULE_MAP[detailLog.module]?.label || detailLog.module],
                ['IP Address', detailLog.ip_address || '—'],
              ].map(([label, val]) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400 mb-1">{label}</p>
                  <p className="text-sm font-medium text-gray-800">{val}</p>
                </div>
              ))}
            </div>
            {detailLog.description && (
              <div>
                <p className="label mb-2">Deskripsi</p>
                <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-700">{detailLog.description}</div>
              </div>
            )}
            {detailLog.old_data && (
              <div>
                <p className="label mb-2">Data Sebelum</p>
                <pre className="bg-red-50 border border-red-100 rounded-xl p-3 text-xs text-red-700 overflow-auto max-h-40">
                  {JSON.stringify(typeof detailLog.old_data === 'string' ? JSON.parse(detailLog.old_data) : detailLog.old_data, null, 2)}
                </pre>
              </div>
            )}
            {detailLog.new_data && (
              <div>
                <p className="label mb-2">Data Sesudah</p>
                <pre className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-xs text-emerald-700 overflow-auto max-h-40">
                  {JSON.stringify(typeof detailLog.new_data === 'string' ? JSON.parse(detailLog.new_data) : detailLog.new_data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={clearModal} onClose={() => setClearModal(false)}
        onConfirm={handleClear} loading={clearing}
        title="Hapus Semua Log" message="Semua audit log akan dihapus permanen. Lanjutkan?" />
    </div>
  );
}
