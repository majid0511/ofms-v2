import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOrg } from '../context/OrgContext';
import {
  LayoutDashboard, ArrowUpDown, CreditCard, Wallet, BarChart3,
  Users, Settings, LogOut, Building2, Shield, ChevronDown,
  Plus, Check, Globe, Tag, X, MessageCircle, FileText
} from 'lucide-react';
import { useState } from 'react';
import CFG from '../config/app';

const NavItem = ({ to, icon: Icon, label, badge, onClick }) => (
  <NavLink to={to} onClick={onClick}
    className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer
       ${isActive ? 'bg-white/15 text-white shadow-sm' : 'text-blue-100/80 hover:bg-white/10 hover:text-white'}`
    }
  >
    <Icon size={17} strokeWidth={2} />
    <span className="flex-1">{label}</span>
    {badge && <span className="bg-white/20 text-white text-xs px-1.5 py-0.5 rounded-full">{badge}</span>}
  </NavLink>
);

function OrgSwitcher({ onClose }) {
  const { orgs, currentOrg, switchOrg, ROLE_LABELS } = useOrg();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSwitch = (org) => {
    switchOrg(org);
    setOpen(false);
    navigate('/');
    onClose?.();
  };

  return (
    <div className="px-4 py-3 border-b border-white/10">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/10 transition-colors"
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 to-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
          {currentOrg?.name?.charAt(0).toUpperCase() || '?'}
        </div>
        <div className="flex-1 min-w-0 text-left">
          <p className="font-semibold text-sm truncate text-white">{currentOrg?.name || 'Pilih Organisasi'}</p>
          <p className="text-blue-200/70 text-xs">{currentOrg ? ROLE_LABELS[currentOrg.role] : 'Belum ada'}</p>
        </div>
        <ChevronDown size={14} className={`text-blue-300 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-2 bg-white/10 backdrop-blur rounded-xl overflow-hidden border border-white/10">
          <p className="px-3 py-2 text-xs text-blue-200/60 font-semibold uppercase tracking-wider">Organisasi Saya</p>
          {orgs.map(org => (
            <button key={org.id} onClick={() => handleSwitch(org)}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/10 transition-colors text-left"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-400 to-blue-500 flex items-center justify-center text-xs font-bold shrink-0">
                {org.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{org.name}</p>
                <p className="text-xs text-blue-200/60">{ROLE_LABELS[org.role]}</p>
              </div>
              {currentOrg?.id === org.id && <Check size={14} className="text-emerald-400 shrink-0" />}
            </button>
          ))}
          <div className="border-t border-white/10 mt-1">
            <NavLink to="/organizations/new" onClick={() => { setOpen(false); onClose?.(); }}
              className="flex items-center gap-2 px-3 py-2.5 text-sm text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Plus size={14} /> Buat Organisasi Baru
            </NavLink>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ open, onClose }) {
  const { user, logout, isSuperAdmin } = useAuth();
  const { currentOrg, orgRole, canAdmin, canOwner, ROLE_COLORS, ROLE_LABELS } = useOrg();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const hasOrg = !!currentOrg;

  const navGroups = [
    {
      label: CFG.menuGroups.finance,
      items: [
        { to: '/', icon: LayoutDashboard, label: CFG.menu.dashboard, show: hasOrg },
        { to: '/transactions', icon: ArrowUpDown, label: CFG.menu.transactions, show: hasOrg },
        { to: '/debts', icon: CreditCard, label: CFG.menu.debts, show: hasOrg },
        { to: '/receivables', icon: Wallet, label: CFG.menu.receivables, show: hasOrg },
        { to: '/reports', icon: BarChart3, label: CFG.menu.reports, show: hasOrg },
        { to: '/invoices', icon: FileText, label: CFG.menu.invoices, show: hasOrg },
      ]
    },
    {
      label: CFG.menuGroups.management,
      items: [
        { to: '/broadcast', icon: MessageCircle, label: CFG.menu.broadcast, show: hasOrg && canAdmin },
        { to: '/categories', icon: Tag, label: CFG.menu.categories, show: hasOrg && canAdmin },
        { to: '/members', icon: Users, label: CFG.menu.members, show: hasOrg && canAdmin },
        { to: '/audit-logs', icon: Shield, label: CFG.menu.auditLog, show: hasOrg && canAdmin },
        { to: '/org-settings', icon: Settings, label: CFG.menu.orgSettings, show: hasOrg && canOwner },
        { to: '/wa-settings', icon: MessageCircle, label: CFG.menu.waSettings, show: hasOrg && canAdmin },
      ]
    },
    {
      label: CFG.menuGroups.platform,
      items: [
        { to: '/organizations', icon: Building2, label: CFG.menu.organizations, show: isSuperAdmin() },
      ]
    }
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0f1e3d] to-[#0a1628] text-white">
      {/* Logo */}
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
            <Globe size={18} />
          </div>
          <div>
            <h1 className="font-bold text-sm leading-tight tracking-tight">OFMS <span className="text-blue-300 font-light">v2</span></h1>
            <p className="text-blue-300/60 text-xs">Multi-Org Finance</p>
          </div>
        </div>
      </div>

      {/* Org Switcher */}
      <OrgSwitcher onClose={onClose} />

      {/* User info */}
      <div className="px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-3 px-1">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-400 to-rose-600 flex items-center justify-center font-bold text-sm shrink-0">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{user?.name}</p>
            {orgRole && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${ROLE_COLORS[orgRole]} bg-opacity-20`}>
                {ROLE_LABELS[orgRole]}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
        {navGroups.map(group => {
          const visible = group.items.filter(i => i.show);
          if (!visible.length) return null;
          return (
            <div key={group.label}>
              <p className="text-blue-300/50 text-xs font-semibold uppercase tracking-widest px-3 mb-2">{group.label}</p>
              <div className="space-y-0.5">
                {visible.map(item => <NavItem key={item.to} {...item} onClick={onClose} />)}
              </div>
            </div>
          );
        })}

        {!hasOrg && (
          <div className="mt-4 mx-2 p-4 bg-white/5 rounded-xl border border-white/10 text-center">
            <Building2 size={24} className="mx-auto mb-2 text-blue-300/50" />
            <p className="text-xs text-blue-200/60">Belum bergabung ke organisasi manapun</p>
            <NavLink to="/organizations/new" onClick={onClose}
              className="mt-3 block text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-lg transition-colors"
            >
              + Buat Organisasi
            </NavLink>
          </div>
        )}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-white/10 space-y-1">
        <NavLink to="/profile" onClick={onClose}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
             ${isActive ? 'bg-white/15 text-white' : 'text-blue-100/80 hover:bg-white/10 hover:text-white'}`
          }
        >
          <div className="w-4 h-4 rounded-full bg-current opacity-70" />
          Profil Saya
        </NavLink>
        <button onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors w-full text-red-300/80 hover:bg-red-500/20 hover:text-red-200"
        >
          <LogOut size={17} />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-64 min-h-screen flex-shrink-0 flex-col fixed left-0 top-0 bottom-0 z-30">
        {sidebarContent}
      </aside>

      {open && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <aside className="relative w-72 flex flex-col shadow-2xl z-50">
            {sidebarContent}
          </aside>
          <button onClick={onClose} className="absolute top-4 left-[18.5rem] z-50 p-2 bg-white rounded-xl text-gray-600 shadow">
            <X size={18} />
          </button>
        </div>
      )}
    </>
  );
}
