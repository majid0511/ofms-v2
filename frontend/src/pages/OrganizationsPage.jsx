import { useState, useEffect } from 'react';
import { useOrg } from '../context/OrgContext';
import { useAuth } from '../context/AuthContext';
import { Building2, Users, ArrowUpDown, Plus, Globe } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function OrganizationsPage() {
  const { orgs, currentOrg, switchOrg, ROLE_COLORS, ROLE_LABELS } = useOrg();
  const { isSuperAdmin } = useAuth();
  const [allOrgs, setAllOrgs] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSuperAdmin()) {
      api.get('/super/organizations').then(({ data }) => setAllOrgs(data.data)).catch(() => {});
    }
  }, []);

  const displayOrgs = isSuperAdmin() ? allOrgs : orgs;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-gray-900 text-xl">{isSuperAdmin() ? 'Semua Organisasi' : 'Organisasi Saya'}</h2>
          <p className="text-gray-500 text-sm mt-0.5">{displayOrgs.length} organisasi</p>
        </div>
        <Link to="/organizations/new" className="btn-primary">
          <Plus size={16} /> Buat Baru
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {displayOrgs.map(org => (
          <div key={org.id}
            onClick={() => { switchOrg(org); navigate('/'); }}
            className={`card cursor-pointer hover:shadow-lg transition-all border-2 ${currentOrg?.id === org.id ? 'border-blue-500' : 'border-transparent hover:border-blue-200'}`}
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
                {org.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-gray-900 leading-tight">{org.name}</h3>
                  {org.role && <span className={`badge ${ROLE_COLORS[org.role]} shrink-0`}>{ROLE_LABELS[org.role]}</span>}
                </div>
                {org.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{org.description}</p>}
                <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Users size={12} />{org.member_count || '?'} anggota</span>
                  <span className="flex items-center gap-1"><Globe size={12} />{org.currency}</span>
                </div>
              </div>
            </div>
            {currentOrg?.id === org.id && (
              <div className="mt-3 pt-3 border-t border-blue-100 text-xs text-blue-600 font-semibold">✓ Aktif sekarang</div>
            )}
          </div>
        ))}

        <Link to="/organizations/new"
          className="card border-2 border-dashed border-gray-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all cursor-pointer flex items-center justify-center gap-3 min-h-[120px]"
        >
          <Plus size={24} className="text-gray-300" />
          <span className="text-gray-400 font-medium">Buat Organisasi Baru</span>
        </Link>
      </div>
    </div>
  );
}
