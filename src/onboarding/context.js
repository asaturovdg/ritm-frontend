import { createContext, useContext } from 'react';

export const OnboardingContext = createContext({ enabled: false, seen: false, active: false, suppressWhatsNew: false });
export const useOnboardingBeta = () => useContext(OnboardingContext);
