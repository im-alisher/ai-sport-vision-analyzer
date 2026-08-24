import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { LogoMark } from './logo-mark';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { buttonClasses, Button } from '@/components/ui/button';

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'Sports', href: '#sports' },
  { label: 'How it works', href: '#how-it-works' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/70 bg-white/80 backdrop-blur-xl dark:border-zinc-800/70 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setMenuOpen(false)}>
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-tight">SportVision</span>
          <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            AI
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
            >
              {link.label}
            </a>
          ))}
          <Link
            to="/history"
            className="rounded-lg px-3 py-2 text-sm text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
          >
            History
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/upload" className={`${buttonClasses('primary', 'sm')} hidden sm:inline-flex`}>
            Get started
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="px-2 md:hidden"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-zinc-200/70 px-4 py-3 dark:border-zinc-800/70 md:hidden">
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/70"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <Link
                to="/history"
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/70"
              >
                Analysis history
              </Link>
            </li>
            <li>
              <Link
                to="/upload"
                onClick={() => setMenuOpen(false)}
                className="mt-1 block rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 px-3 py-2 text-center text-sm font-medium text-white"
              >
                Get started
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
