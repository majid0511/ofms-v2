// src/pages/ReportsPage.jsx

import { useState, useEffect } from 'react';
import { Download, FileText, FileSpreadsheet, BarChart3, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell
} from 'recharts';
import { LoadingPage, StatCard } from '../components/common';
import { formatCurrency, MONTHS, YEARS } from '../utils/format';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useOrg } from '../context/OrgContext';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

export default function ReportsPage() {
  const { currentOrg } = useOrg();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports/monthly', { params: { month, year } });
      setReport(data.data);
    } catch (err) {
      toast.error('Gagal memuat laporan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (currentOrg) load(); }, [month, year, currentOrg?.id]);

  const handleExport = async (type) => {
    setExporting(type);
    try {
      const url = `/api/reports/export/${type}?month=${month}&year=${year}`;
      const token = localStorage.getItem('ofms_token');
      const orgId = JSON.parse(localStorage.getItem('ofms_current_org') || '{}')?.id;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, 'x-org-id': orgId } });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `laporan-${month}-${year}.${type === 'excel' ? 'xlsx' : 'pdf'}`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast.success(`Berhasil export ${type.toUpperCase()}`);
    } catch {
      toast.error(`Gagal export ${type}`);
    } finally {
      setExporting('');
    }
  };

  // Build category breakdown for chart
  const catBreakdown = () => {
    if (!report?.transactions) return [];
    const map = {};
    report.transactions.forEach(t => {
      if (t.type === 'expense') {
        const k = t.category_name || 'Lain-lain';
        map[k] = (map[k] || 0) + parseFloat(t.amount);
      }
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  };

  // Daily chart data
  const dailyData = () => {
    if (!report?.transactions) return [];
    const map = {};
    report.transactions.forEach(t => {
      const day = new Date(t.transaction_date).getDate();
      if (!map[day]) map[day] = { day, pemasukan: 0, pengeluaran: 0 };
      if (t.type === 'income') map[day].pemasukan += parseFloat(t.amount);
      else map[day].pengeluaran += parseFloat(t.amount);
    });
    return Object.values(map).sort((a, b) => a.day - b.day);
  };

  const summary = report?.summary || {};
  const balance = (parseFloat(summary.total_income) || 0) - (parseFloat(summary.total_expense) || 0);

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900">Laporan Keuangan</h2>
          <p className="text-gray-400 text-sm mt-0.5">Ringkasan keuangan bulanan organisasi</p>
        </div>

        {/* Period selector + Export */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="input !py-2 text-sm w-36"
            value={month}
            onChange={e => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select
            className="input !py-2 text-sm w-28"
            value={year}
            onChange={e => setYear(Number(e.target.value))}
          >
            {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button
            onClick={() => handleExport('excel')}
            disabled={!!exporting}
            className="btn-success text-xs py-2"
          >
            <FileSpreadsheet size={15} />
            {exporting === 'excel' ? 'Exporting...' : 'Excel'}
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={!!exporting}
            className="btn-danger text-xs py-2"
          >
            <FileText size={15} />
            {exporting === 'pdf' ? 'Exporting...' : 'PDF'}
          </button>
        </div>
      </div>

      {loading ? <LoadingPage /> : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Pemasukan"
              value={formatCurrency(summary.total_income, true)}
              icon={TrendingUp}
              color="green"
              subtitle={`${MONTHS[month - 1]} ${year}`}
            />
            <StatCard
              title="Total Pengeluaran"
              value={formatCurrency(summary.total_expense, true)}
              icon={TrendingDown}
              color="red"
              subtitle={`${MONTHS[month - 1]} ${year}`}
            />
            <StatCard
              title="Saldo Periode"
              value={formatCurrency(balance, true)}
              icon={Wallet}
              color={balance >= 0 ? 'blue' : 'red'}
              subtitle="Pemasukan - Pengeluaran"
            />
            <StatCard
              title="Total Transaksi"
              value={report?.transactions?.length || 0}
              icon={BarChart3}
              color="purple"
              subtitle="Semua jenis"
            />
          </div>

          {/* Debt & Receivable Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card">
              <h3 className="font-display font-bold text-gray-900 mb-4">Ringkasan Hutang Aktif</h3>
              <div className="flex items-center justify-between py-3 border-b border-gray-50">
                <span className="text-sm text-gray-500">Jumlah Record</span>
                <span className="font-semibold">{report?.debt_summary?.count || 0} hutang</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-sm text-gray-500">Total Sisa Hutang</span>
                <span className="font-semibold text-red-600 font-num">
                  {formatCurrency(report?.debt_summary?.total || 0)}
                </span>
              </div>
            </div>
            <div className="card">
              <h3 className="font-display font-bold text-gray-900 mb-4">Ringkasan Piutang Aktif</h3>
              <div className="flex items-center justify-between py-3 border-b border-gray-50">
                <span className="text-sm text-gray-500">Jumlah Record</span>
                <span className="font-semibold">{report?.receivable_summary?.count || 0} piutang</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-sm text-gray-500">Total Sisa Piutang</span>
                <span className="font-semibold text-blue-600 font-num">
                  {formatCurrency(report?.receivable_summary?.total || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Daily Bar Chart */}
            <div className="card lg:col-span-2">
              <h3 className="font-display font-bold text-gray-900 mb-1">Transaksi Harian</h3>
              <p className="text-xs text-gray-400 mb-5">Pemasukan & pengeluaran per tanggal</p>
              {dailyData().length === 0 ? (
                <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
                  Tidak ada transaksi pada periode ini
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={dailyData()} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#9ca3af' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={v => `${(v / 1e6).toFixed(0)}jt`}
                    />
                    <Tooltip
                      formatter={(v) => formatCurrency(v)}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="pemasukan" name="Pemasukan" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Pie — expense by category */}
            <div className="card">
              <h3 className="font-display font-bold text-gray-900 mb-1">Komposisi Pengeluaran</h3>
              <p className="text-xs text-gray-400 mb-3">Per kategori bulan ini</p>
              {catBreakdown().length === 0 ? (
                <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
                  Tidak ada pengeluaran
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={catBreakdown()}
                        cx="50%" cy="50%"
                        innerRadius={50} outerRadius={75}
                        dataKey="value"
                        paddingAngle={3}
                      >
                        {catBreakdown().map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v) => formatCurrency(v)}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1.5 mt-2">
                    {catBreakdown().map((c, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                          <span className="text-gray-600 truncate max-w-[90px]">{c.name}</span>
                        </div>
                        <span className="font-semibold text-gray-800 font-num">{formatCurrency(c.value, true)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Transaction Detail Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="font-display font-bold text-gray-900">
                Detail Transaksi — {MONTHS[month - 1]} {year}
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">{report?.transactions?.length || 0} transaksi</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-6 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Tanggal</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Jenis</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Kategori</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Keterangan</th>
                    <th className="text-right px-6 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {!report?.transactions?.length ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-gray-400 text-sm">
                        Tidak ada transaksi pada periode ini
                      </td>
                    </tr>
                  ) : report.transactions.map(t => (
                    <tr key={t.id} className="table-row-hover">
                      <td className="px-6 py-3 text-gray-500 text-xs whitespace-nowrap">
                        {new Date(t.transaction_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                      </td>
                      <td className="px-4 py-3">
                        <span className={t.type === 'income' ? 'badge-green' : 'badge-red'}>
                          {t.type === 'income' ? 'Masuk' : 'Keluar'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">{t.category_name || '-'}</td>
                      <td className="px-4 py-3 text-xs text-gray-500 max-w-[200px] truncate">{t.description || '-'}</td>
                      <td className="px-6 py-3 text-right">
                        <span className={`font-semibold text-sm font-num ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                          {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {report?.transactions?.length > 0 && (
                  <tfoot>
                    <tr className="bg-gray-50 border-t border-gray-200">
                      <td colSpan={4} className="px-6 py-3 font-bold text-sm text-gray-700">Saldo Periode</td>
                      <td className="px-6 py-3 text-right">
                        <span className={`font-bold text-sm font-num ${balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {balance >= 0 ? '+' : ''}{formatCurrency(balance)}
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
