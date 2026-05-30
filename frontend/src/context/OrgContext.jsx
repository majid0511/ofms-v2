// OrgContext.jsx — Current organization state & switcher

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import CFG from '../config/app';

const OrgContext = createContext(null);

export const OrgProvider = ({ children, initialOrgs = [] }) => {
  const [orgs, setOrgs] = useState(initialOrgs);
  const [currentOrg, setCurrentOrgState] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ofms_current_org')); } catch { return null; }
  });
  const [bootstrapped, setBootstrapped] = useState(false);

  const switchOrg = useCallback((org) => {
    setCurrentOrgState(org);
    if (org) {
      localStorage.setItem('ofms_current_org', JSON.stringify(org));
      api.defaults.headers['x-org-id'] = org.id;
    } else {
      localStorage.removeItem('ofms_current_org');
      delete api.defaults.headers['x-org-id'];
    }
  }, []);

  // On mount: if token exists but orgs is empty, fetch from /auth/me (page refresh case)
  useEffect(() => {
    const token = localStorage.getItem('ofms_token');
    if (!token) { setBootstrapped(true); return; }

    if (initialOrgs.length > 0) {
      setOrgs(initialOrgs);
      setBootstrapped(true);
      return;
    }

    // Refresh path — restore orgs from API
    api.get('/auth/me').then(({ data }) => {
      const fetchedOrgs = data.data?.organizations || [];
      setOrgs(fetchedOrgs);

      // Validate stored currentOrg against fresh list
      const stored = (() => { try { return JSON.parse(localStorage.getItem('ofms_current_org')); } catch { return null; } })();
      if (stored) {
        const fresh = fetchedOrgs.find(o => o.id === stored.id);
        switchOrg(fresh || fetchedOrgs[0] || null);
      } else if (fetchedOrgs.length > 0) {
        switchOrg(fetchedOrgs[0]);
      }
    }).catch(() => {
      // Token invalid — let 401 interceptor handle redirect
    }).finally(() => {
      setBootstrapped(true);
    });
  }, []);

  // When orgs list set externally (after login), sync header + default org
  useEffect(() => {
    if (!bootstrapped || orgs.length === 0) return;
    if (!currentOrg) {
      switchOrg(orgs[0]);
    } else {
      // Keep header in sync
      api.defaults.headers['x-org-id'] = currentOrg.id;
    }
  }, [orgs, bootstrapped]);

  const refreshOrgs = async () => {
    try {
      const { data } = await api.get('/organizations/my');
      const fresh = data.data || [];
      setOrgs(fresh);
      if (currentOrg) {
        const updated = fresh.find(o => o.id === currentOrg.id);
        switchOrg(updated || fresh[0] || null);
      }
    } catch {}
  };

  const orgRole = currentOrg?.role || null;
  const canEdit = ['owner', 'admin', 'treasurer'].includes(orgRole);
  const canAdmin = ['owner', 'admin'].includes(orgRole);
  const canOwner = orgRole === 'owner';
  const isViewer = orgRole === 'viewer';

  const ROLE_COLORS = Object.fromEntries(
    Object.entries(CFG.colors.roles).map(([k, v]) => [k, `${v.bg} ${v.text}`])
  );
  const ROLE_LABELS = CFG.roles;

  return (
    <OrgContext.Provider value={{
      orgs, setOrgs, currentOrg, switchOrg, refreshOrgs, bootstrapped,
      orgRole, canEdit, canAdmin, canOwner, isViewer,
      ROLE_COLORS, ROLE_LABELS,
    }}>
      {children}
    </OrgContext.Provider>
  );
};

export const useOrg = () => useContext(OrgContext);
