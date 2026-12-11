import { useEffect, useState } from 'react';
import { hasAuthenticatedProfile } from '../data/featureFlags.js';
import { useAuth } from './AuthContext.jsx';
import { WinterThemeContext } from './winterTheme.js';
import './WinterTheme.css';

function readPreference(key) {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

export function WinterThemeProvider({ children }) {
  const auth = useAuth();
  const available = hasAuthenticatedProfile(auth);
  const storageKey = `ritm_winter_theme:${auth.userId}`;
  const [preferences, setPreferences] = useState({});
  const enabled = available && (preferences[storageKey] ?? readPreference(storageKey));

  useEffect(() => {
    document.documentElement.toggleAttribute('data-winter-theme', enabled);
    return () => document.documentElement.removeAttribute('data-winter-theme');
  }, [enabled]);

  function setEnabled(next) {
    if (!available) return;
    setPreferences(previous => ({ ...previous, [storageKey]: next }));
    try {
      localStorage.setItem(storageKey, next ? 'on' : 'off');
    } catch {
      // The preference remains available for the current session.
    }
  }

  return <WinterThemeContext.Provider value={{ available, enabled, setEnabled }}>
    {children}
  </WinterThemeContext.Provider>;
}
