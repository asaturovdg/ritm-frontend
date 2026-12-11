import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../components/AuthContext.jsx';
import { useWhatsNew } from '../components/WhatsNew/WhatsNewContext.jsx';
import { hasAuthenticatedProfile } from '../data/featureFlags.js';
import { completionKey, hasSeenOnboarding } from './model.js';
import './fonts.css';
import './Onboarding.css';
import { OnboardingContext } from './context.js';

export function OnboardingProvider({ children }) {
  const auth = useAuth();
  const location = useLocation();
  const whatsNew = useWhatsNew();
  const [seenAccounts, setSeenAccounts] = useState(() => new Set());
  const enabled = hasAuthenticatedProfile(auth);
  const accountId = String(auth.userId);
  const seen = enabled && (seenAccounts.has(accountId) || hasSeenOnboarding(accountId));
  const active = enabled && location.pathname === '/onboarding';

  useEffect(() => {
    document.documentElement.classList.toggle('onboarding-beta', enabled);
    return () => document.documentElement.classList.remove('onboarding-beta');
  }, [enabled]);

  const markSeen = useCallback(() => {
    if (!active) return;
    if (!hasSeenOnboarding(accountId)) {
      try { localStorage.setItem(completionKey(accountId), 'seen'); } catch { /* The current session tracks the view. */ }
    }
    setSeenAccounts(previous => previous.has(accountId) ? previous : new Set([...previous, accountId]));
  }, [active, accountId]);

  const markComplete = useCallback(() => {
    try { localStorage.setItem(completionKey(accountId), 'done'); } catch { /* The view is tracked for this session. */ }
    whatsNew?.dismiss();
  }, [accountId, whatsNew]);

  const value = useMemo(() => ({
    enabled, seen, active, markSeen, markComplete,
    suppressWhatsNew: !auth.isAuthReady || auth.isCheckingAuth || auth.showInputCode || (enabled && (!seen || active)),
  }), [enabled, seen, active, markSeen, markComplete, auth.isAuthReady, auth.isCheckingAuth, auth.showInputCode]);

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

