import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../components/AuthContext.jsx';
import { useWhatsNew } from '../components/WhatsNew/WhatsNewContext.jsx';
import { ONBOARDING_ALLOWLIST } from '../data/featureFlags.js';
import { canAccessOnboarding, completionKey, hasCompletedOnboarding } from './model.js';
import './fonts.css';
import './Onboarding.css';
import { OnboardingContext } from './context.js';

export function OnboardingProvider({ children }) {
  const auth = useAuth();
  const location = useLocation();
  const whatsNew = useWhatsNew();
  const [completedAccounts, setCompletedAccounts] = useState(() => new Set());
  const enabled = canAccessOnboarding(ONBOARDING_ALLOWLIST, auth);
  const completed = completedAccounts.has(String(auth.userId)) || hasCompletedOnboarding(auth.userId);
  const active = enabled && location.pathname === '/onboarding';

  useEffect(() => {
    document.documentElement.classList.toggle('onboarding-beta', enabled);
    return () => document.documentElement.classList.remove('onboarding-beta');
  }, [enabled]);

  const markComplete = useCallback(() => {
    const id = String(auth.userId);
    try { localStorage.setItem(completionKey(id), 'done'); } catch { /* Completion still survives this session. */ }
    setCompletedAccounts(previous => new Set([...previous, id]));
    whatsNew?.dismiss();
  }, [auth.userId, whatsNew]);

  const value = useMemo(() => ({
    enabled, completed, active, markComplete,
    suppressWhatsNew: !auth.isAuthReady || auth.isCheckingAuth || auth.showInputCode || (enabled && (!completed || active)),
  }), [enabled, completed, active, markComplete, auth.isAuthReady, auth.isCheckingAuth, auth.showInputCode]);

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

