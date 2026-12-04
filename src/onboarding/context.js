import { createContext, useContext } from 'react';

export const OnboardingContext = createContext({ enabled: false, completed: false, active: false, suppressWhatsNew: false });
export const useOnboardingBeta = () => useContext(OnboardingContext);
