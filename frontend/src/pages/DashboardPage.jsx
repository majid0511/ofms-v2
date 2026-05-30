import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, Wallet, CreditCard, ArrowUpRight, Receipt, RefreshCw, Building2, Users } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { StatCard, LoadingPage, Badge } from '../components/common';
import { formatCurrency, formatShortDate } from '../utils/format';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useOrg } from '../context/OrgContext';
import CFG from '../config/app';
import { useNavigate } from 'react-router-dom';

const MONTH_NAMES = CFG.dashboard.monthNames;
const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899'];

export default function DashboardPage() {
  const [balance, setBalance] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [recentTxn, setRecentTxn] = useState([]);
  const [catData, setCatData] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { currentOrg, orgs, canEdit, ROLE_COLORS, ROLE_LABELS } = useOrg();
  const navigate = useNavigate();
  const year = new Date().getFullYear();

  const load = async () => {
    if (!currentOrg) { setLoading(false); return; }
    setLoading(true);
    try {
      const [balRes, monthRes, txnRes] = await Promise.all([
        api.get('/transactions/summary/balance'),
        api.get('/transactions/summary/monthly', { params: { year } }),
        api.get('/transactions', { params: { limit: 8, page: 1 } }),
      ]);
      setBalance(balRes.data.data);
      const filled = Array.from({ length: 12 }, (_, i) => {
        const found = monthRes.data.data.find(m => m.month === i + 1);
        return { name: MONTH_NAMES[i], pemasukan: parseFloat(found?.total_income || 0), pengeluaran: parseFloat(found?.total_expense || 0) };
      });
      setMonthly(filled);
      const txns = txnRes.data.data || [];
      setRecentTxn(txns);
      const catMap = {};
      txns.filter(t => t.type === 'expense').forEach(t => { const k = t.category_name || 'Lain-lain'; catMap[k] = (catMap[k] || 0) + parseFloat(t.amount); });
      setCatData(Object.entries(catMap).map(([name, value]) => ({ name, value })));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [currentOrg?.id]);

  if (loading) return <LoadingPage />;

  // No org state
  if (!currentOrg) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mb-6">
          <Building2 size={36} className="text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Selamat datang, {user?.name?.split(' ')[0]}!</h2>
        <p className="text-gray-500 mb-8 max-w-sm">Anda belum bergabung ke organisasi manapun. Buat organisasi baru atau minta diundang oleh admin organisasi.</p>
        <div className="flex gap-3">
          <Link to="/organizations/new" className="btn-primary"><Building2 size={16} /> Buat Organisasi</Link>
          {orgs.length > 0 && <Link to="/organizations" className="btn-secondary"><Users size={16} /> Lihat Organisasi Saya</Link>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-gray-900 text-xl">Selamat datang, {user?.name?.split(' ')[0]}! 👋</h2>
          <p className="text-gray-500 text-sm mt-0.5">Ringkasan keuangan <span className="font-semibold text-gray-700">{currentOrg.name}</span></p>
        </div>
        <button onClick={load} className="btn-secondary text-xs"><RefreshCw size={14} /> Perbarui</button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Saldo Saat Ini" value={formatCurrency(balance?.balance, true)} icon={Wallet} color="blue" subtitle="Total keseluruhan" />
        <StatCard title="Total Pemasukan" value={formatCurrency(balance?.total_income, true)} icon={TrendingUp} color="green" subtitle="Semua waktu" />
        <StatCard title="Total Pengeluaran" value={formatCurrency(balance?.total_expense, true)} icon={TrendingDown} color="red" subtitle="Semua waktu" />
        <StatCard title="Hutang Aktif" value={formatCurrency(balance?.remaining_debt, true)} icon={CreditCard} color="amber" subtitle="Belum lunas" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-gray-900">Arus Keuangan {year}</h3>
              <p className="text-gray-400 text-xs mt-0.5">Pemasukan vs Pengeluaran per bulan</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthly}>
              <defs>
                <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1e6).toFixed(0)}jt`} />
              <Tooltip formatter={v => formatCurrency(v)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }} />
              <Area type="monotone" dataKey="pemasukan" name="Pemasukan" stroke="#10b981" strokeWidth={2.5} fill="url(#colorIn)" dot={false} />
              <Area type="monotone" dataKey="pengeluaran" name="Pengeluaran" stroke="#ef4444" strokeWidth={2.5} fill="url(#colorOut)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-bold text-gray-900 mb-1">Pengeluaran per Kategori</h3>
          <p className="text-gray-400 text-xs mb-5">Distribusi pengeluaran terkini</p>
          {catData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={catData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                  {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v => formatCurrency(v)} contentStyle={{ borderRadius: '12px', border: 'none', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400 text-sm">Belum ada data</div>
          )}
          <div className="space-y-2 mt-2">
            {catData.slice(0, 4).map((c, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-gray-600 truncate max-w-[100px]">{c.name}</span>
                </div>
                <span className="font-semibold text-gray-800 font-num">{formatCurrency(c.value, true)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="font-bold text-gray-900 mb-4">Ringkasan Cepat</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2.5 border-b border-gray-50">
              <span className="text-sm text-gray-500">Piutang Aktif</span>
              <span className="font-semibold text-blue-600 font-num">{formatCurrency(balance?.remaining_receivable, true)}</span>
            </div>
            <div className="flex justify-between items-center py-2.5 border-b border-gray-50">
              <span className="text-sm text-gray-500">Hutang Belum Lunas</span>
              <span className="font-semibold text-red-600 font-num">{formatCurrency(balance?.remaining_debt, true)}</span>
            </div>
            <div className="flex justify-between items-center py-2.5">
              <span className="text-sm font-semibold text-gray-700">Saldo Bersih</span>
              <span className="font-bold text-gray-900 font-num text-lg">{formatCurrency(balance?.balance, true)}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <Link to="/debts" className="btn-secondary text-xs justify-center py-2"><CreditCard size={14} /> Hutang</Link>
            <Link to="/receivables" className="btn-secondary text-xs justify-center py-2"><Wallet size={14} /> Piutang</Link>
          </div>
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900">Transaksi Terbaru</h3>
            <Link to="/transactions" className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1">Lihat semua <ArrowUpRight size={12} /></Link>
          </div>
          {recentTxn.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <Receipt size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Belum ada transaksi</p>
              {canEdit && <Link to="/transactions" className="mt-3 inline-block text-xs text-blue-600 hover:underline">+ Tambah transaksi pertama</Link>}
            </div>
          ) : (
            <div className="space-y-1">
              {recentTxn.slice(0, 6).map(t => (
                <div key={t.id} className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${t.type === 'income' ? 'bg-emerald-100' : 'bg-red-100'}`}>
                      {t.type === 'income' ? <TrendingUp size={16} className="text-emerald-600" /> : <TrendingDown size={16} className="text-red-600" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800 leading-tight">{t.description || t.category_name || '-'}</p>
                      <p className="text-xs text-gray-400">{formatShortDate(t.transaction_date)} · {t.category_name}</p>
                    </div>
                  </div>
                  <span className={`font-semibold text-sm font-num ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, true)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
