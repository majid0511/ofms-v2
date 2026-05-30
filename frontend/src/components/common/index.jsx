// src/components/common/index.jsx — Shared UI components

import { Loader2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

// ---- Loading Spinner ----
export const Spinner = ({ size = 20, className = '' }) => (
  <Loader2 size={size} className={`animate-spin ${className}`} />
);

// ---- Loading Page ----
export const LoadingPage = () => (
  <div className="flex items-center justify-center h-64">
    <div className="text-center">
      <Spinner size={32} className="text-navy mx-auto mb-3" />
      <p className="text-gray-500 text-sm">Memuat data...</p>
    </div>
  </div>
);

// ---- Error Alert ----
export const ErrorAlert = ({ message }) => (
  <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm">
    <AlertCircle size={18} className="shrink-0" />
    <span>{message || 'Terjadi kesalahan'}</span>
  </div>
);

// ---- Empty State ----
export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="text-center py-16">
    {Icon && <Icon size={40} className="mx-auto text-gray-300 mb-4" />}
    <h3 className="font-semibold text-gray-600 mb-1">{title}</h3>
    {description && <p className="text-gray-400 text-sm mb-4">{description}</p>}
    {action}
  </div>
);

// ---- Modal ----
export const Modal = ({ open, onClose, title, children, size = 'md' }) => {
  if (!open) return null;
  const sizeMap = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizeMap[size]} modal-enter max-h-[90vh] flex flex-col`}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-display font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600 transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-6">{children}</div>
      </div>
    </div>
  );
};

// ---- Confirm Dialog ----
export const ConfirmDialog = ({ open, onClose, onConfirm, title, message, loading }) => (
  <Modal open={open} onClose={onClose} title={title || 'Konfirmasi'} size="sm">
    <p className="text-gray-600 text-sm mb-6">{message || 'Apakah Anda yakin?'}</p>
    <div className="flex gap-3 justify-end">
      <button onClick={onClose} className="btn-secondary">Batal</button>
      <button onClick={onConfirm} disabled={loading} className="btn-danger">
        {loading ? <Spinner size={16} /> : null} Hapus
      </button>
    </div>
  </Modal>
);

// ---- Stats Card ----
export const StatCard = ({ title, value, icon: Icon, color = 'blue', change, subtitle }) => {
  const colors = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', icon: 'bg-blue-100' },
    green: { bg: 'bg-emerald-50', text: 'text-emerald-600', icon: 'bg-emerald-100' },
    red: { bg: 'bg-red-50', text: 'text-red-600', icon: 'bg-red-100' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', icon: 'bg-amber-100' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', icon: 'bg-purple-100' },
  };
  const c = colors[color] || colors.blue;

  return (
    <div className="card hover:shadow-card-hover transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl ${c.icon} flex items-center justify-center`}>
          <Icon size={22} className={c.text} strokeWidth={2} />
        </div>
        {change !== undefined && (
          <span className={`text-xs font-semibold px-2 py-1 rounded-lg ${change >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
            {change >= 0 ? '+' : ''}{change}%
          </span>
        )}
      </div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{title}</p>
      <p className="font-display font-bold text-2xl text-gray-900 font-num">{value}</p>
      {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
    </div>
  );
};

// ---- Pagination ----
export const Pagination = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-sm text-gray-500">Halaman {page} dari {totalPages}</p>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

// ---- Badge ----
export const Badge = ({ status }) => {
  const map = {
    paid: ['badge-green', 'Lunas'],
    installment: ['badge-yellow', 'Cicilan'],
    unpaid: ['badge-red', 'Belum Bayar'],
    income: ['badge-green', 'Pemasukan'],
    expense: ['badge-red', 'Pengeluaran'],
    admin: ['badge-blue', 'Admin'],
    treasurer: ['badge-yellow', 'Bendahara'],
    member: ['badge-gray', 'Anggota'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return <span className={cls}>{label}</span>;
};

// ---- Progress Bar ----
export const ProgressBar = ({ value, max, color = 'blue' }) => {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  const colorMap = {
    blue: 'bg-blue-500',
    green: 'bg-emerald-500',
    red: 'bg-red-500',
    amber: 'bg-amber-500',
  };
  return (
    <div className="w-full bg-gray-100 rounded-full h-2">
      <div
        className={`h-2 rounded-full transition-all duration-500 ${colorMap[color] || colorMap.blue}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};
