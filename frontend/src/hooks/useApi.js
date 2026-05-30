// hooks/useApi.js — Custom hooks untuk semua operasi API

import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useOrg } from '../context/OrgContext';

// ─── Generic fetch dengan org-awareness ───────────────────────
export const useFetch = (url, params = {}, deps = []) => {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const { currentOrg }        = useOrg();
  const abortRef              = useRef(null);

  const fetch = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    try {
      const { data: res } = await api.get(url, {
        params,
        signal: abortRef.current.signal,
      });
      setData(res.data);
      setError(null);
    } catch (err) {
      if (err.name === 'CanceledError') return;
      const msg = err.response?.data?.message || 'Gagal memuat data';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [url, JSON.stringify(params), currentOrg?.id, ...deps]);

  useEffect(() => {
    if (currentOrg) fetch();
    return () => abortRef.current?.abort();
  }, [fetch]);

  return { data, loading, error, refetch: fetch, setData };
};

// ─── Submit (POST/PUT/DELETE) dengan loading + toast ──────────
export const useSubmit = () => {
  const [loading, setLoading] = useState(false);

  const submit = async (fn, { successMsg, errorMsg, onSuccess, onError } = {}) => {
    setLoading(true);
    try {
      const result = await fn();
      if (successMsg) toast.success(successMsg);
      onSuccess?.(result);
      return { success: true, data: result };
    } catch (err) {
      const msg = errorMsg || err.response?.data?.message || 'Terjadi kesalahan';
      toast.error(msg);
      onError?.(err);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  return { loading, submit };
};

// ─── Paginated fetch ──────────────────────────────────────────
export const usePaginated = (url, filters = {}) => {
  const [items, setItems]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const { currentOrg }            = useOrg();

  const load = useCallback(async (page = 1) => {
    if (!currentOrg) return;
    setLoading(true);
    try {
      const params = { page, limit: 15, ...filters };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const { data } = await api.get(url, { params });
      setItems(data.data || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [url, JSON.stringify(filters), currentOrg?.id]);

  useEffect(() => { load(1); }, [load]);

  return { items, loading, pagination, load, setItems };
};

// ─── Hook khusus transaksi ────────────────────────────────────
export const useTransactions = (filters) => {
  const { items, loading, pagination, load } = usePaginated('/transactions', filters);
  const { submit } = useSubmit();

  const create = (form) => submit(
    () => api.post('/transactions', form),
    { successMsg: 'Transaksi ditambahkan' }
  );

  const update = (id, form) => submit(
    () => api.put(`/transactions/${id}`, form),
    { successMsg: 'Transaksi diperbarui' }
  );

  const remove = (id) => submit(
    () => api.delete(`/transactions/${id}`),
    { successMsg: 'Transaksi dihapus' }
  );

  return { transactions: items, loading, pagination, load, create, update, remove };
};

// ─── Hook khusus hutang ───────────────────────────────────────
export const useDebts = (filters) => {
  const { items, loading, pagination, load } = usePaginated('/debts', filters);
  const { submit } = useSubmit();

  const create = (form) => submit(
    () => api.post('/debts', form),
    { successMsg: 'Hutang dicatat' }
  );

  const update = (id, form) => submit(
    () => api.put(`/debts/${id}`, form),
    { successMsg: 'Hutang diperbarui' }
  );

  const remove = (id) => submit(
    () => api.delete(`/debts/${id}`),
    { successMsg: 'Hutang dihapus' }
  );

  const addPayment = (id, form) => submit(
    () => api.post(`/debts/${id}/payments`, form),
    { successMsg: 'Pembayaran dicatat' }
  );

  return { debts: items, loading, pagination, load, create, update, remove, addPayment };
};

// ─── Hook khusus piutang ──────────────────────────────────────
export const useReceivables = (filters) => {
  const { items, loading, pagination, load } = usePaginated('/receivables', filters);
  const { submit } = useSubmit();

  const create = (form) => submit(
    () => api.post('/receivables', form),
    { successMsg: 'Piutang dicatat' }
  );

  const update = (id, form) => submit(
    () => api.put(`/receivables/${id}`, form),
    { successMsg: 'Piutang diperbarui' }
  );

  const remove = (id) => submit(
    () => api.delete(`/receivables/${id}`),
    { successMsg: 'Piutang dihapus' }
  );

  const addPayment = (id, form) => submit(
    () => api.post(`/receivables/${id}/payments`, form),
    { successMsg: 'Pembayaran dicatat' }
  );

  return { receivables: items, loading, pagination, load, create, update, remove, addPayment };
};

// ─── Hook untuk balance & monthly summary ────────────────────
export const useBalance = () => {
  const { data, loading, refetch } = useFetch('/transactions/summary/balance');
  return { balance: data, loading, refetch };
};

export const useMonthlySummary = (year) => {
  const { data, loading } = useFetch('/transactions/summary/monthly', { year });
  return { monthly: data || [], loading };
};

// ─── Hook untuk kategori ──────────────────────────────────────
export const useCategories = (type = '') => {
  const { data, loading, refetch } = useFetch('/categories', type ? { type } : {});
  const { submit } = useSubmit();

  const create = (form) => submit(
    () => api.post('/categories', form),
    { successMsg: 'Kategori dibuat' }
  );

  const update = (id, form) => submit(
    () => api.put(`/categories/${id}`, form),
    { successMsg: 'Kategori diperbarui' }
  );

  const remove = (id) => submit(
    () => api.delete(`/categories/${id}`),
    { successMsg: 'Kategori dihapus' }
  );

  return { categories: data || [], loading, refetch, create, update, remove };
};

// ─── Hook untuk members ───────────────────────────────────────
export const useMembers = () => {
  const { currentOrg }            = useOrg();
  const [members, setMembers]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const { submit }                = useSubmit();

  const load = useCallback(async () => {
    if (!currentOrg) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/org/${currentOrg.id}/members`);
      setMembers(data.data || []);
    } catch { toast.error('Gagal memuat anggota'); }
    finally { setLoading(false); }
  }, [currentOrg?.id]);

  useEffect(() => { load(); }, [load]);

  const addExisting = (form) => submit(
    () => api.post(`/org/${currentOrg.id}/members`, form),
    { successMsg: 'Anggota ditambahkan' }
  );

  const inviteNew = (form) => submit(
    () => api.post(`/org/${currentOrg.id}/members/invite-new`, form),
    { successMsg: 'Akun berhasil dibuat dan ditambahkan' }
  );

  const updateRole = (userId, role) => submit(
    () => api.put(`/org/${currentOrg.id}/members/${userId}`, { role }),
    { successMsg: 'Role diperbarui' }
  );

  const remove = (userId) => submit(
    () => api.delete(`/org/${currentOrg.id}/members/${userId}`),
    { successMsg: 'Anggota dihapus' }
  );

  const transferOwnership = (userId) => submit(
    () => api.post(`/org/${currentOrg.id}/members/${userId}/transfer-ownership`),
    { successMsg: 'Kepemilikan berhasil ditransfer' }
  );

  return { members, loading, load, addExisting, inviteNew, updateRole, remove, transferOwnership };
};

// ─── Hook untuk invoice ───────────────────────────────────────
export const useInvoices = (filters) => {
  const { currentOrg } = useOrg();
  const { items, loading, pagination, load } = usePaginated(
    currentOrg ? `/org/${currentOrg.id}/invoices` : null,
    filters
  );
  const { submit } = useSubmit();

  const create = (form) => submit(
    () => api.post(`/org/${currentOrg.id}/invoices`, form),
    { successMsg: 'Invoice dibuat' }
  );

  const update = (id, form) => submit(
    () => api.put(`/org/${currentOrg.id}/invoices/${id}`, form),
    { successMsg: 'Invoice diperbarui' }
  );

  const remove = (id) => submit(
    () => api.delete(`/org/${currentOrg.id}/invoices/${id}`),
    { successMsg: 'Invoice dihapus' }
  );

  const downloadPDF = async (inv) => {
    const token = localStorage.getItem('ofms_token');
    const base  = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const res   = await fetch(`${base}/org/${currentOrg.id}/invoices/${inv.id}/pdf`, {
      headers: { Authorization: `Bearer ${token}`, 'x-org-id': currentOrg.id },
    });
    if (!res.ok) throw new Error('Gagal generate PDF');
    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: `invoice-${inv.invoice_number}.pdf` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return { invoices: items, loading, pagination, load, create, update, remove, downloadPDF };
};

// ─── Hook untuk broadcast ─────────────────────────────────────
export const useBroadcast = () => {
  const { currentOrg }              = useOrg();
  const [history, setHistory]       = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [loadingHist, setLoadingHist] = useState(false);
  const [loadingRecip, setLoadingRecip] = useState(false);
  const { loading: sending, submit } = useSubmit();

  const loadHistory = async () => {
    if (!currentOrg) return;
    setLoadingHist(true);
    try {
      const { data } = await api.get(`/org/${currentOrg.id}/broadcasts`);
      setHistory(data.data || []);
    } catch {} finally { setLoadingHist(false); }
  };

  const loadRecipients = async () => {
    if (!currentOrg) return;
    setLoadingRecip(true);
    try {
      const { data } = await api.get(`/org/${currentOrg.id}/broadcasts/recipients`);
      setRecipients(data.data || []);
    } catch {} finally { setLoadingRecip(false); }
  };

  const send = (form) => submit(
    () => api.post(`/org/${currentOrg.id}/broadcasts`, form),
    { successMsg: `Broadcast dikirim ke ${form.recipient_numbers?.length || 0} penerima` }
  );

  return { history, recipients, sending, loadingHist, loadingRecip, loadHistory, loadRecipients, send };
};

// ─── Hook untuk WA Settings ───────────────────────────────────
export const useWaSettings = () => {
  const { currentOrg }          = useOrg();
  const [settings, setSettings] = useState(null);
  const [logs, setLogs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const { submit }              = useSubmit();

  const load = useCallback(async () => {
    if (!currentOrg) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/org/${currentOrg.id}/wa-settings`);
      setSettings(data.data);
    } catch {} finally { setLoading(false); }
  }, [currentOrg?.id]);

  useEffect(() => { load(); }, [load]);

  const save = (form) => submit(
    () => api.put(`/org/${currentOrg.id}/wa-settings`, form),
    { successMsg: 'Pengaturan WA disimpan', onSuccess: load }
  );

  const testSend = (testNumber) => submit(
    () => api.post(`/org/${currentOrg.id}/wa-settings/test`, { test_number: testNumber }),
    { successMsg: `Pesan tes dikirim ke ${testNumber}` }
  );

  const loadLogs = async () => {
    const { data } = await api.get(`/org/${currentOrg.id}/wa-logs`);
    setLogs(data.data || []);
  };

  const clearLogs = () => submit(
    () => api.delete(`/org/${currentOrg.id}/wa-logs`),
    { successMsg: 'Log dihapus', onSuccess: () => setLogs([]) }
  );

  return { settings, logs, loading, load, save, testSend, loadLogs, clearLogs };
};

// ─── Hook untuk audit log ─────────────────────────────────────
export const useAuditLog = (filters) => {
  const { currentOrg } = useOrg();
  const { items, loading, pagination, load } = usePaginated('/audit-logs', filters);
  const { submit } = useSubmit();

  const clear = () => submit(
    () => api.delete('/audit-logs/clear'),
    { successMsg: 'Audit log dihapus' }
  );

  return { logs: items, loading, pagination, load, clear };
};
