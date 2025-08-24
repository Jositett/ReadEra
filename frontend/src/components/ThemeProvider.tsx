'use client';

import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';
type ReaderTheme = 'light' | 'dark' | 'sepia' | 'night';

interface ThemeContextType {
  theme: Theme;
  readerTheme: ReaderTheme;
  setTheme: (theme: Theme) => void;
  setReaderTheme: (theme: ReaderTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('system');
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme;
    const savedReaderTheme = localStorage.getItem('readerTheme') as ReaderTheme;
    
    if (savedTheme) setTheme(savedTheme);
    if (savedReaderTheme) setReaderTheme(savedReaderTheme);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }

    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('readerTheme', readerTheme);
  }, [readerTheme]);

  return (
    <ThemeContext.Provider value={{ theme, readerTheme, setTheme, setReaderTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};