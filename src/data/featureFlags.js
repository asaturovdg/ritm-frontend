// Sentinel: фича раскатана на всех пользователей.
export const ALL_USERS = Symbol('all');

export const FEATURED_ALLOWLIST = ALL_USERS;

export const CALENDAR_ALLOWLIST = ALL_USERS;

export const NOT_INTERESTED_ALLOWLIST = ALL_USERS;

export const hasFeature = (allowlist, userId) =>
  allowlist === ALL_USERS || allowlist.has(Number(userId));

export function hasAuthenticatedProfile(auth) {
  return Boolean(auth.isAuthReady && !auth.isCheckingAuth && !auth.showInputCode
    && auth.userId != null && auth.userData?.id != null && String(auth.userData.id) === String(auth.userId));
}

export function isUITester(auth) {
  return hasTesterFlag(auth, 'is_ui_tester');
}

export function isBlueProfileTester(auth) {
  return hasTesterFlag(auth, 'is_blue_profile_tester');
}

function hasTesterFlag(auth, flag) {
  return hasAuthenticatedProfile(auth) && auth.userData[flag] === true;
}
