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

// Default context value to prevent undefined errors
const defaultContextValue: ThemeContextType = {
  theme: 'light',
  readerTheme: 'light',
  setTheme: () => {},
  setReaderTheme: () => {},
};

const ThemeContext = createContext<ThemeContextType>(defaultContextValue);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<Theme>('light');
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>('light');

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem('theme') as Theme;
    const savedReaderTheme = localStorage.getItem('readerTheme') as ReaderTheme;
    
    if (savedTheme) setTheme(savedTheme);
    if (savedReaderTheme) setReaderTheme(savedReaderTheme);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }

    localStorage.setItem('theme', theme);
  }, [theme, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem('readerTheme', readerTheme);
  }, [readerTheme, mounted]);

  return (
    <ThemeContext.Provider value={{ theme, readerTheme, setTheme, setReaderTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  return context;
};