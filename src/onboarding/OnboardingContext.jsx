import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../components/AuthContext.jsx';
import { useWhatsNew } from '../components/WhatsNew/WhatsNewContext.jsx';
import { hasAuthenticatedProfile } from '../data/featureFlags.js';
import { hasSeenOnboarding } from './model.js';
import './fonts.css';
import './Onboarding.css';
import { OnboardingContext } from './context.js';

export function OnboardingProvider({ children }) {
  const auth = useAuth();
  const location = useLocation();
  const whatsNew = useWhatsNew();
  const [seenAccounts, setSeenAccounts] = useState(() => new Set());
  const viewRequests = useRef(new Map());
  const enabled = hasAuthenticatedProfile(auth);
  const accountId = String(auth.userId);
  const legacySeen = enabled && hasSeenOnboarding(accountId);
  const serverSeen = auth.userData?.onboarding_seen === true || seenAccounts.has(accountId);
  const shouldOffer = enabled && auth.userData.onboarding_seen === false && !serverSeen && !legacySeen;
  const active = enabled && location.pathname === '/onboarding';
  const { token } = auth;

  useEffect(() => {
    document.documentElement.classList.toggle('onboarding-beta', enabled);
    return () => document.documentElement.classList.remove('onboarding-beta');
  }, [enabled]);

  const recordView = useCallback(() => {
    const pending = viewRequests.current.get(accountId);
    if (pending) return pending;

    const request = fetch('https://ritmevents.ru/api/v1/users/me/onboarding-view', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).then(async response => {
      if (!response.ok) throw new Error('Failed to record onboarding view');
      const { first_view: firstView } = await response.json();
      if (typeof firstView !== 'boolean') throw new Error('Invalid onboarding view response');
      setSeenAccounts(previous => previous.has(accountId) ? previous : new Set([...previous, accountId]));
      return firstView;
    }).finally(() => viewRequests.current.delete(accountId));
    viewRequests.current.set(accountId, request);
    return request;
  }, [accountId, token]);

  useEffect(() => {
    if (!legacySeen || serverSeen || auth.userData?.onboarding_seen !== false) return;
    void recordView().catch(() => { /* Keep the legacy marker and retry on the next launch. */ });
  }, [auth.userData?.onboarding_seen, legacySeen, serverSeen, recordView]);

  const markComplete = useCallback(() => { whatsNew?.dismiss(); }, [whatsNew]);

  const value = useMemo(() => ({
    enabled, shouldOffer, legacySeen, active, recordView, markComplete,
    suppressWhatsNew: !auth.isAuthReady || auth.isCheckingAuth || auth.showInputCode || shouldOffer || active,
  }), [enabled, shouldOffer, legacySeen, active, recordView, markComplete, auth.isAuthReady, auth.isCheckingAuth, auth.showInputCode]);

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

