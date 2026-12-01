
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  getCurrentUser,
  getAccessToken,
  logout,
} from '../services/api/authService.js';

const RoleContext = createContext(null);

export const ROLES = {
  INVESTIGATOR: 'INVESTIGATOR',
  FORENSIC_USER: 'FORENSIC_USER',
  ADMINISTRATOR: 'ADMINISTRATOR',
};

export const ROLE_LABELS = {
  INVESTIGATOR: 'Investigator',
  FORENSIC_USER: 'Forensic / Department User',
  ADMINISTRATOR: 'Administrator',
};

function normalizeRole(value) {
  const role = String(value || '').toUpperCase();

  if (role === 'ADMIN' || role === 'ADMINISTRATOR') {
    return ROLES.ADMINISTRATOR;
  }

  if (role === 'INVESTIGATOR') {
    return ROLES.INVESTIGATOR;
  }

  if (
    role === 'USER' ||
    role === 'FORENSIC_USER'
  ) {
    return ROLES.FORENSIC_USER;
  }

  return null;
}

export function RoleProvider({ children }) {
  const [role, setRole] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!getAccessToken()) {
        if (active) setAuthLoading(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser();
        const actualRole = normalizeRole(currentUser.role);

        if (!actualRole) {
          logout();

          if (active) {
            setRole(null);
            setUser(null);
          }

          return;
        }

        if (active) {
          setUser(currentUser);
          setRole(actualRole);
        }
      } catch {
        logout();

        if (active) {
          setRole(null);
          setUser(null);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      role,
      setRole,
      user,
      setUser,
      authLoading,
      isAuthenticated: Boolean(role && user),
      canEnterEvents:
        role === ROLES.FORENSIC_USER ||
        role === ROLES.ADMINISTRATOR,
      canConfigureWorkflows:
        role === ROLES.ADMINISTRATOR,
      canReviewAnomalies:
        role === ROLES.INVESTIGATOR ||
        role === ROLES.ADMINISTRATOR,
    }),
    [role, user, authLoading]
  );

  return (
    <RoleContext.Provider value={value}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);

  if (!context) {
    throw new Error(
      'useRole must be used within a RoleProvider'
    );
  }

  return context;
}
