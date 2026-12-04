// Sentinel: фича раскатана на всех пользователей.
export const ALL_USERS = Symbol('all');

export const FEATURED_ALLOWLIST = ALL_USERS;

export const CALENDAR_ALLOWLIST = ALL_USERS;

export const NOT_INTERESTED_ALLOWLIST = ALL_USERS;

// ID пользователей из API users/me, которым открыт тестовый онбординг.
export const ONBOARDING_ALLOWLIST = new Set([88, 147]);

export const hasFeature = (allowlist, userId) =>
  allowlist === ALL_USERS || allowlist.has(Number(userId));
