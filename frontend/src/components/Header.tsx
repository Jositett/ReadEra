'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ThemeToggle } from './ThemeToggle';
import UserDropdown from './UserDropdown';
import { useAuth } from '../lib/auth';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout } = useAuth();

  return (
    <header className="bg-background border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link href="/" className="text-2xl font-bold text-primary">
              ReadEra
            </Link>
          </div>

          <nav className="hidden md:flex space-x-8">
            <Link href="/library" className="text-muted-foreground hover:text-primary transition-colors">
              Library
            </Link>
            <Link href="/progress" className="text-muted-foreground hover:text-primary transition-colors">
              Progress
            </Link>
            <Link href="/highlights" className="text-muted-foreground hover:text-primary transition-colors">
              Highlights
            </Link>
            {user?.role === 'ADMIN' && (
              <>
                <Link href="/admin/upload" className="text-muted-foreground hover:text-primary transition-colors">
                  Upload
                </Link>
                <Link href="/admin/dashboard" className="text-muted-foreground hover:text-primary transition-colors">
                  Admin
                </Link>
              </>
            )}
          </nav>

          <div className="hidden md:flex items-center space-x-4">
            <ThemeToggle />
            {user ? (
              <UserDropdown />
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="md:hidden flex items-center space-x-2">
            <ThemeToggle />
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-md hover:bg-secondary transition-colors"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="md:hidden border-t border-border">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              <Link href="/library" className="block px-3 py-2 text-muted-foreground hover:text-primary transition-colors">
                Library
              </Link>
              <Link href="/progress" className="block px-3 py-2 text-muted-foreground hover:text-primary transition-colors">
                Progress
              </Link>
              <Link href="/highlights" className="block px-3 py-2 text-muted-foreground hover:text-primary transition-colors">
                Highlights
              </Link>
              {user ? (
                <>
                  <Link href="/dashboard" className="block px-3 py-2 text-muted-foreground hover:text-primary transition-colors">
                    Dashboard
                  </Link>
                  <Link href="/profile" className="block px-3 py-2 text-muted-foreground hover:text-primary transition-colors">
                    Profile
                  </Link>
                  <button
                    onClick={logout}
                    className="block px-3 py-2 text-muted-foreground hover:text-primary transition-colors w-full text-left"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="block px-3 py-2 text-muted-foreground hover:text-primary transition-colors">
                    Sign In
                  </Link>
                  <Link href="/register" className="block px-3 py-2 text-primary font-medium">
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}