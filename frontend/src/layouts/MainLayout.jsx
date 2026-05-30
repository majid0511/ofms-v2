import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Bell, ChevronRight } from 'lucide-react';
import Sidebar from './Sidebar';
import { useAuth } from '../context/AuthContext';
import { useOrg } from '../context/OrgContext';
import CFG from '../config/app';

const PAGE_TITLES = {
  '/':                  CFG.menu.dashboard,
  '/transactions':      CFG.menu.transactions,
  '/debts':             CFG.menu.debts,
  '/receivables':       CFG.menu.receivables,
  '/reports':           CFG.menu.reports,
  '/categories':        CFG.menu.categories,
  '/members':           CFG.menu.members,
  '/audit-logs':        CFG.menu.auditLog,
  '/organizations':     CFG.menu.organizations || 'Organisasi',
  '/organizations/new': 'Buat Organisasi',
  '/org-settings':      CFG.menu.orgSettings,
  '/wa-settings':       CFG.menu.waSettings,
  '/broadcast':         CFG.menu.broadcast,
  '/invoices':          CFG.menu.invoices,
  '/profile':           CFG.menu.profile,
};

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { currentOrg, ROLE_COLORS, ROLE_LABELS, orgRole } = useOrg();
  const navigate = useNavigate();

  const title = PAGE_TITLES[pathname] || 'OFMS';

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col lg:ml-64 min-w-0">
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
          <div className="flex items-center justify-between h-16 px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl hover:bg-gray-100 text-gray-600">
                <Menu size={20} />
              </button>
              <div>
                {currentOrg && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-0.5">
                    <span className="truncate max-w-[120px]">{currentOrg.name}</span>
                    <ChevronRight size={10} />
                    {orgRole && <span className={`badge text-[10px] py-0 px-1.5 ${ROLE_COLORS[orgRole]}`}>{ROLE_LABELS[orgRole]}</span>}
                  </div>
                )}
                <h2 className="font-bold text-gray-900 text-lg leading-tight">{title}</h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <p className="text-xs text-gray-400 hidden md:block">
                {new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
              <button onClick={() => navigate('/profile')}
                className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-400 to-rose-600 flex items-center justify-center text-white font-bold text-sm cursor-pointer hover:shadow-lg transition-shadow"
              >
                {user?.name?.charAt(0).toUpperCase()}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
