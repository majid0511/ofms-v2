// src/utils/format.js — Formatting helpers

export const formatCurrency = (amount, compact = false) => {
  const num = parseFloat(amount) || 0;
  if (compact && num >= 1_000_000_000) return `Rp ${(num / 1_000_000_000).toFixed(1)}M`;
  if (compact && num >= 1_000_000) return `Rp ${(num / 1_000_000).toFixed(1)}jt`;
  if (compact && num >= 1_000) return `Rp ${(num / 1_000).toFixed(0)}rb`;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0
  }).format(num);
};

export const formatDate = (dateStr, opts = {}) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', ...opts
  });
};

export const formatShortDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

export const getStatusBadge = (status) => {
  const map = {
    paid: 'badge-green',
    installment: 'badge-yellow',
    unpaid: 'badge-red',
    income: 'badge-green',
    expense: 'badge-red',
  };
  return map[status] || 'badge-gray';
};

export const getStatusLabel = (status) => {
  const map = {
    paid: 'Lunas',
    installment: 'Cicilan',
    unpaid: 'Belum Bayar',
    income: 'Pemasukan',
    expense: 'Pengeluaran',
    admin: 'Admin',
    treasurer: 'Bendahara',
    member: 'Anggota',
  };
  return map[status] || status;
};

export const YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
