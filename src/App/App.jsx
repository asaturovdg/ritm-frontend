import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

import InviteAccept from '../components/InviteAccept/InviteAccept';
import EventsDigest from '../components/eventsDigest/EventsDigest';
import Featured from '../pages/Featured/Featured';
import Event from '../pages/eventPage/Event';
import { Profile } from '../pages/Profile/Profile';
import Submissions from '../pages/Submissions/Submissions';
import Moderation from '../pages/Moderation/Moderation.jsx';
import FloatingMenu from '../components/FloatingMenu/FloatingMenu.jsx';
import Login from '../components/Login/Login.jsx';
import { TransitionContext } from '../components/TransitionContext';
import WinterGarland from '../components/WinterGarland.jsx';
import { useWinterTheme } from '../components/winterTheme.js';

import { useSwipeNavigation } from '../hooks/useSwipeNavigation';
import { useAuth } from '../components/AuthContext.jsx';
import { useAppTabs } from '../hooks/useAppTabs';
import { isBlueProfileTester, isUITester } from '../data/featureFlags.js';
import { enableDesktopFullscreen } from '../platform/telegramFullscreen.js';
import { waitForPlatformSdk } from '../platform/waitForSdk.js';
import { claimStoredReferral, parseEventStartParam, parseRefStartParam, storeReferralCode } from '../utils/referral.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import './App.css';
import './Responsive.css';
import { useOnboardingBeta } from '../onboarding/context.js';
import { shouldOfferOnboarding } from '../onboarding/model.js';
import { subscribeBackButton } from '../platform/backButton.js';

const OnboardingRoute = lazy(() => import('../onboarding/Onboarding.jsx'));

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  // Keep in sync with the side navigation breakpoint in Responsive.css.
  const hasSideNav = useMediaQuery('(min-width: 1024px)');
  const auth = useAuth();
  const { isAuthReady, isCheckingAuth, showInputCode, token, userId } = auth;
  const { TABS, TAB_PATHS, hasFeatured } = useAppTabs();
  const { enabled: onboardingEnabled, shouldOffer: shouldOfferOnboardingToAccount } = useOnboardingBeta();
  const { enabled: winterEnabled } = useWinterTheme();
  const onboardingOfferedFor = useRef(null);

  const [prevPath, setPrevPath] = useState(location.pathname);
  const [transitionConfig, setTransitionConfig] = useState({ direction: 0, type: 'tab' });
  const lastStartParamRef = useRef(null);
  const initialLocationRef = useRef(location);
  const initialNavigationDoneRef = useRef(false);
  const tokenRef = useRef(token);
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const curr = location.pathname;
  // Adjusting state during render when the path changes (React's
  // "storing information from previous renders" pattern).
  if (prevPath !== curr) {
    const prev = prevPath;
    const isTab = (p) => TAB_PATHS.includes(p);
    const isEvent = (p) => p.startsWith('/events/');
    if (isTab(prev) && isTab(curr)) {
      const pi = TAB_PATHS.indexOf(prev);
      const ci = TAB_PATHS.indexOf(curr);
      setTransitionConfig({ direction: ci > pi ? 1 : -1, type: 'tab', key: location.key });
    } else if (isTab(prev) && isEvent(curr)) {
      setTransitionConfig({ direction: 0, type: 'event-enter' });
    } else if (isEvent(prev) && isTab(curr)) {
      setTransitionConfig({ direction: 0, type: 'event-exit' });
    }
    setPrevPath(curr);
  }

  // Telegram desktop fullscreen is in testing: UI testers only for now.
  const fullscreenTester = auth.platform === 'telegram' && isUITester(auth);
  const fullscreenEnabled = useRef(false);
  useEffect(() => {
    if (!fullscreenTester || fullscreenEnabled.current) return;
    fullscreenEnabled.current = true;
    enableDesktopFullscreen(window.Telegram?.WebApp);
  }, [fullscreenTester]);

  useEffect(() => {
    if (!shouldOfferOnboardingToAccount || onboardingOfferedFor.current === userId) return;
    let cancelled = false;
    waitForPlatformSdk().then(() => {
      const startParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param
        || window.WebApp?.initDataUnsafe?.start_param
        || new URLSearchParams(window.location.search).get('WebAppStartParam');
      if (cancelled || !shouldOfferOnboarding(initialLocationRef.current, location.pathname, startParam)) return;
      onboardingOfferedFor.current = userId;
      navigate('/onboarding', { replace: true, state: { from: location.pathname } });
    });
    return () => { cancelled = true; };
  }, [shouldOfferOnboardingToAccount, userId, location.pathname, navigate]);

  // Telegram/Max deep-links (invite + event + calendar).
  // Re-checked on every foreground (not just mount): iOS often keeps the mini app's
  // WebView alive in the background, so tapping a new startapp link just resumes the
  // existing page instead of remounting it — without this, the user is left on whatever
  // screen (e.g. profile) was open before backgrounding instead of the shared event.
  useEffect(() => {
    let cancelled = false;

    const getStartParam = () =>
      window.Telegram?.WebApp?.initDataUnsafe?.start_param ||
      window.WebApp?.initDataUnsafe?.start_param ||
      new URLSearchParams(window.location.search).get('WebAppStartParam');

    const checkStartParam = () => {
      const startParam = getStartParam();
      if (!startParam || startParam === lastStartParamRef.current) return;
      lastStartParamRef.current = startParam;

      if (startParam.startsWith('invite_')) {
        navigate(`/invite/assistant/${startParam.replace('invite_', '')}`, { replace: true });
      } else if (startParam.startsWith('event_')) {
        const parsed = parseEventStartParam(startParam);
        if (parsed) {
          storeReferralCode(parsed.code);
          claimStoredReferral(tokenRef.current);
          navigate(`/events/${parsed.eventId}`, { replace: true });
        }
      } else if (startParam.startsWith('ref_')) {
        storeReferralCode(parseRefStartParam(startParam));
        claimStoredReferral(tokenRef.current);
      } else if (startParam.startsWith('cal_')) {
        const [, provider, eventId] = startParam.split('_');
        navigate(`/events/${eventId}?cal=${provider}`, { replace: true });
      } else if (startParam.startsWith('calerr_')) {
        const [, provider, eventId] = startParam.split('_');
        navigate(`/events/${eventId}?calerr=${provider}`, { replace: true });
      }
    };

    waitForPlatformSdk().then(() => {
      if (!cancelled) checkStartParam();
    });

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkStartParam();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [navigate]);

  // Own SDK back-button visibility across routes, including animated exits.
  useEffect(() => {
    const sdk = window.Telegram?.WebApp || window.WebApp;
    if (!sdk?.BackButton) return;
    if (location.pathname === '/onboarding') {
      sdk.BackButton.show?.();
      return;
    }

    if (location.pathname.includes('/events/')) {
      sdk.BackButton.show?.();
      const handleBack = () => navigate(location.state?.from === 'featured' ? '/featured' : '/');
      return subscribeBackButton(sdk, handleBack);
    } else {
      sdk.BackButton.hide?.();
    }
  }, [location, navigate]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const redirectPath = urlParams.get('redirect');
    if (redirectPath?.startsWith('/invite/assistant/')) {
      navigate(`/invite/assistant/${redirectPath.split('/').pop()}`, { replace: true });
    }
  }, [navigate]);

  // Web referral links: ?ref=<code> on any page. Kept in storage until the user is authorized.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('ref');
    if (!code) return;

    storeReferralCode(code);
    params.delete('ref');
    const query = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
  }, []);

  useEffect(() => {
    if (isAuthReady && token) claimStoredReferral(token);
  }, [isAuthReady, token]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('calendar_connected');
    const provider = params.get('provider');
    const calendarError = params.get('calendar_error');

    if (connected === 'true' && provider) {
      localStorage.setItem('calendar_connected', JSON.stringify({ provider, ts: Date.now() }));
      window.history.replaceState({}, '', window.location.pathname);
    } else if (calendarError) {
      localStorage.setItem('calendar_error', JSON.stringify({ error: calendarError, ts: Date.now() }));
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Only redirect the initial home page; later visits to / open the digest.
  useEffect(() => {
    if (initialNavigationDoneRef.current) return;
    initialNavigationDoneRef.current = true;
    const initialLocation = initialLocationRef.current;
    const params = new URLSearchParams(initialLocation.search);
    if (initialLocation.pathname !== '/' || params.get('redirect') || !hasFeatured) return;
    navigate({ pathname: '/featured', search: window.location.search, hash: window.location.hash }, { replace: true });
  }, [hasFeatured, navigate]);

  const getActiveTab = () => {
    if (location.pathname === '/featured') return 'featured';
    if (location.pathname === '/' || location.pathname.includes('/events/')) return 'events';
    if (location.pathname === '/profile') return 'profile';
    if (location.pathname === '/submissions') return 'submissions';
    if (location.pathname === '/moderation') return 'moderation';
    return 'events';
  };

  const handleTabChange = (tab) => {
    const paths = {
      featured: '/featured',
      events: '/',
      profile: '/profile',
      submissions: '/submissions',
      moderation: '/moderation',
    };
    const targetPath = paths[tab] ?? '/';
    if (targetPath === location.pathname) return;
    navigate(targetPath);
  };

  const activeTab = getActiveTab();
  const isEventPage = location.pathname.startsWith('/events/');
  const isOnboardingPage = location.pathname === '/onboarding';
  const blueProfile = curr === '/profile' && isBlueProfileTester(auth);
  const useFullWidth = blueProfile || (onboardingEnabled && (isOnboardingPage || curr === '/profile'));
  const isTabRoute = TAB_PATHS.includes(curr);
  const showFloatingMenu = isAuthReady && isTabRoute;
  const tabSlideDirection = isTabRoute && transitionConfig.type === 'tab' && transitionConfig.key === location.key
    ? transitionConfig.direction : undefined;
  const bindSwipe = useSwipeNavigation({
    currentIndex: TAB_PATHS.indexOf(location.pathname),
    itemCount: TAB_PATHS.length,
    onSwipe: ({ targetIndex, inBounds }) => {
      if (inBounds) navigate(TAB_PATHS[targetIndex]);
    },
    enabled: !isEventPage && !isOnboardingPage && activeTab !== 'profile',
    ignoreSelector: '.featured-carousel',
  });

  // The main tab shell stays mounted while its scrollable screen changes.
  const pageVariants = {
    initial: (cfg) => {
      if (prefersReduced) return { opacity: 0 };
      if (cfg.type === 'event-enter') return { opacity: 0, y: 16 };
      if (cfg.type === 'event-exit')  return { opacity: 0, y: 0 };
      return { x: `${cfg.direction > 0 ? 100 : -100}%`, opacity: 0 };
    },
    animate: { x: '0%', y: 0, opacity: 1 },
    exit: (cfg) => {
      if (prefersReduced) return { opacity: 0 };
      if (cfg.type === 'event-enter' || cfg.type === 'event-exit') return { opacity: 0 };
      return { x: `${cfg.direction > 0 ? -100 : 100}%`, opacity: 0 };
    },
  };

  const isEventRoute = curr.startsWith('/events/') || curr.startsWith('/invite/');
  const activeTransition = isEventRoute
    ? { duration: 0.25, ease: 'easeOut' }
    : { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] };

  return (
    <TransitionContext.Provider value={transitionConfig}>
          <div className={`app-container${useFullWidth ? ' app-container--full-width' : ''}${blueProfile ? ' app-container--blue-profile' : ''}`}>

            <div className="app-content" {...bindSwipe()}>
              <AnimatePresence initial={false} custom={transitionConfig}>
                <motion.div
                  key={isTabRoute ? 'main-tabs' : location.key}
                  className="page-transition-shell"
                  custom={transitionConfig}
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={activeTransition}
                >
                  <div
                    key={location.key}
                    className={`page-wrapper${curr === '/profile' ? ' page-wrapper--profile' : ''}${isOnboardingPage ? ' page-wrapper--onboarding' : ''}`}
                    data-main-tab-slide={tabSlideDirection}
                  >
                    {showInputCode && !isCheckingAuth ? <Login /> : <Routes location={location}>
                      <Route path='/featured' element={hasFeatured ? <Featured /> : <Navigate to="/" replace />} />
                      <Route path='/' element={<EventsDigest />} />
                      <Route path='/events/:id' element={<Event />} />
                      <Route path='/profile' element={<Profile />} />
                      <Route path='/onboarding' element={<Suspense fallback={<div className="onboarding-wait" role="status">Загрузка</div>}><OnboardingRoute /></Suspense>} />
                      <Route path='/submissions' element={<Submissions />} />
                      <Route path='/moderation' element={<Moderation />} />
                      <Route path='/invite/assistant/:token' element={<InviteAccept />} />
                      <Route path='*' element={<Navigate to="/" replace />} />
                    </Routes>}
                  </div>
                </motion.div>
              </AnimatePresence>
              {!showInputCode && showFloatingMenu && <FloatingMenu tab={activeTab} />}
            </div>

            <AnimatePresence>
              {!showInputCode && (hasSideNav || !isEventPage) && !isOnboardingPage && isAuthReady && (
                <motion.nav
                  className="bottom-nav"
                  initial={hasSideNav ? false : { y: '100%' }}
                  animate={{ y: 0 }}
                  exit={hasSideNav ? { opacity: 0 } : { y: '100%' }}
                  transition={{ duration: prefersReduced ? 0 : 0.25, ease: 'easeInOut' }}
                >
                  {winterEnabled && <WinterGarland />}
                  {hasSideNav && (
                    <button type="button" className="side-nav-brand" aria-label="рИТм, на главную" onClick={() => handleTabChange('events')}>
                      рИТм
                    </button>
                  )}
                  {TABS.map(({ id, label, Icon }) => {
                    const isActive = activeTab === id;
                    return (
                      <button
                        key={id}
                        className={`nav-btn${isActive ? ' active' : ''}`}
                        onClick={() => handleTabChange(id)}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="nav-indicator"
                            className="nav-indicator"
                            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                          />
                        )}
                        <Icon
                          size={20}
                          strokeWidth={isActive ? 2 : 1.5}
                          className="nav-icon"
                        />
                        <span className="nav-label">{label}</span>
                      </button>
                    );
                  })}
                </motion.nav>
              )}
            </AnimatePresence>

          </div>
    </TransitionContext.Provider>
  );
}
