import { createContext, useContext } from 'react';

export const OnboardingContext = createContext({ enabled: false, shouldOffer: false, active: false, suppressWhatsNew: false });
export const useOnboardingBeta = () => useContext(OnboardingContext);
