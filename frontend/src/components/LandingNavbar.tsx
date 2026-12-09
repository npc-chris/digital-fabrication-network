'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { List, X } from '@phosphor-icons/react';

import Logo from '@/components/Logo';
import UserDropdown from '@/components/UserDropdown';
import { HeadwayChangelogButton } from '@/components/HeadwayWidget';
import { verifySession } from '@/lib/auth';

type LandingNavUser = {
  id?: number;
  role?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  [key: string]: unknown;
};

type LandingNavbarProps = {
  active?: 'home' | 'research' | 'prototyping' | 'stakeholders' | 'blog' | null;
  fixed?: boolean;
};

const navLinks = [
  { href: '/', label: 'Home', key: 'home' },
  { href: '/research', label: 'Research', key: 'research' },
  { href: '/prototyping', label: 'Prototyping', key: 'prototyping' },
  { href: '/stakeholders', label: 'Stakeholders', key: 'stakeholders' },
] as const;

export default function LandingNavbar({ active = null, fixed = true }: LandingNavbarProps) {
  const [user, setUser] = useState<LandingNavUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const result = await verifySession();
        if (result.isAuthenticated && result.user) {
          setUser(result.user as LandingNavUser);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    };

    loadUser();

    const onAuthTokenSet = () => {
      loadUser();
    };

    const onAuthTokenCleared = () => {
      setUser(null);
    };

    window.addEventListener('auth-token-set', onAuthTokenSet);
    window.addEventListener('auth-token-cleared', onAuthTokenCleared);

    return () => {
      window.removeEventListener('auth-token-set', onAuthTokenSet);
      window.removeEventListener('auth-token-cleared', onAuthTokenCleared);
    };
  }, []);

  const containerClass = fixed
    ? 'nav-enter fixed top-0 z-50 w-full border-b border-slate-200 bg-white/85 shadow-sm backdrop-blur-xl'
    : 'w-full border-b border-slate-200 bg-white/85 shadow-sm backdrop-blur-xl';

  return (
    <header className={containerClass}>
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
          <Logo priority className="h-8 sm:h-9 w-auto object-contain" />
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((link) => {
            const isActive = active === link.key;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={[
                  'text-xs sm:text-sm transition-colors',
                  isActive
                    ? 'border-b-2 border-sky-700 pb-0.5 font-bold text-sky-700'
                    : 'font-medium text-slate-600 hover:text-sky-900',
                ].join(' ')}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 sm:gap-3 md:flex">
          <HeadwayChangelogButton />
          {user ? (
            <>
              {user.role === 'admin' || user.role === 'platform_manager' ? (
                <Link
                  href="/admin"
                  className="rounded-lg bg-[#f2f4f6] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#004873] transition-colors hover:bg-[#e6e8ea]"
                >
                  Admin
                </Link>
              ) : (
                <Link
                  href="/"
                  className="rounded-lg bg-[#f2f4f6] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#004873] transition-colors hover:bg-[#e6e8ea]"
                >
                  Home
                </Link>
              )}
              {user.email ? (
                <UserDropdown
                  user={{
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    role: user.role,
                    avatar: user.avatar,
                  }}
                />
              ) : null}
            </>
          ) : (
            <>
              <Link href="/coming-soon" className="rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 transition-colors hover:text-sky-800">
                Sign In
              </Link>
              <Link
                href="/coming-soon"
                className="rounded-lg bg-gradient-to-b from-[#006098] to-[#007abf] px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-sky-900/15 transition-all hover:-translate-y-0.5 hover:shadow-sky-500/30 active:scale-95"
              >
                Join Network
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white/95 px-4 py-4 shadow-lg backdrop-blur-xl md:hidden">
          <nav className="space-y-1.5">
            {navLinks.map((link) => {
              const isActive = active === link.key;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={[
                    'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-sky-50 text-[#006098]'
                      : 'text-slate-700 hover:bg-slate-100/80',
                  ].join(' ')}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{link.label}</span>
                  {isActive && <div className="h-1.5 w-1.5 rounded-full bg-[#006098]" />}
                </Link>
              );
            })}
            <div className="pt-1">
              <HeadwayChangelogButton className="w-full justify-start rounded-xl px-3.5 py-2.5 text-sm font-semibold" />
            </div>
          </nav>

          <div className="mt-4 border-t border-slate-200 pt-4">
            {user ? (
              <div className="space-y-2">
                <Link
                  href={user.role === 'admin' || user.role === 'platform_manager' ? '/admin' : '/'}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#004873] hover:bg-slate-100"
                  onClick={() => setMenuOpen(false)}
                >
                  {user.role === 'admin' || user.role === 'platform_manager' ? 'Admin Dashboard' : 'Home'}
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/coming-soon"
                  className="flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  href="/coming-soon"
                  className="flex items-center justify-center rounded-xl bg-gradient-to-b from-[#006098] to-[#007abf] px-3 py-2.5 text-center text-sm font-semibold text-white shadow-sm"
                  onClick={() => setMenuOpen(false)}
                >
                  Join Network
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
