import { createContext, useContext } from 'react';

export const WinterThemeContext = createContext({ available: false, enabled: false });

export const useWinterTheme = () => useContext(WinterThemeContext);
