// src/context/ThemeContext.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

type ThemeType = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: ThemeType;
  isDark: boolean;
  colors: typeof lightColors;
  setTheme: (theme: ThemeType) => Promise<void>;
}

const lightColors = {
  primary: '#667eea',
  secondary: '#764ba2',
  background: '#f5f7fa',
  card: '#ffffff',
  text: '#1a1a2e',
  textSecondary: '#6c757d',
  border: '#e9ecef',
  success: '#10b981',
  error: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
};

const darkColors = {
  primary: '#8b5cf6',
  secondary: '#a78bfa',
  background: '#0f172a',
  card: '#1e293b',
  text: '#f1f5f9',
  textSecondary: '#94a3b8',
  border: '#334155',
  success: '#34d399',
  error: '#f87171',
  warning: '#fbbf24',
  info: '#60a5fa',
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};

export const ThemeProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [theme, setThemeState] = useState<ThemeType>('light');
  const [isDark, setIsDark] = useState(false);
  const {user} = useAuth();

  useEffect(() => {
    loadTheme();
  }, [user]);

  const loadTheme = async () => {
    try {
      const key = user ? `theme_${user.id}` : 'theme_guest';
      const savedTheme = await AsyncStorage.getItem(key);
      const themeValue = (savedTheme as ThemeType) || 'light';
      setThemeState(themeValue);
      applyTheme(themeValue);
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  };

  const applyTheme = (themeValue: ThemeType) => {
    let dark = false;
    if (themeValue === 'system') {
      dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
    } else if (themeValue === 'dark') {
      dark = true;
    }
    setIsDark(dark);
  };

  const setTheme = async (newTheme: ThemeType) => {
    const key = user ? `theme_${user.id}` : 'theme_guest';
    await AsyncStorage.setItem(key, newTheme);
    setThemeState(newTheme);
    applyTheme(newTheme);
  };

  const colors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{theme, isDark, colors, setTheme}}>
      {children}
    </ThemeContext.Provider>
  );
};