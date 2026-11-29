import Link from 'next/link';
import { Logo } from '@/components/logo';
import { days, formatDay, meta, personas } from '@/lib/data';
import { AuthNav } from './auth-nav';
import { ThemeToggle } from './theme-toggle';
import type { Trust } from '@/lib/types';

export function TrustChip({ trust, count }: { trust: Trust; count?: number }) {
  return <span className={`chip ${trust}`}>{trust}{count && trust === 'Confirmed' ? ` · ${count}` : ''}</span>;
}

export function TopBar({ persona, day, path, landing }: { persona?: string; day?: string; path?: (p: string, d: string) => string; landing?: boolean }) {
  return (
    <header className="top">
      <div className="wrap wide">
        <Link href="/" className="logo"><Logo /></Link>
        {persona && day && path ? (
          <div className="row">
            <nav className="seg" aria-label="Reader">
              {personas.map((p) => (
                <Link key={p.id} href={path(p.id, day)} className={p.id === persona ? 'on' : ''}>{p.name.split(' ')[0]}</Link>
              ))}
            </nav>
            <nav className="seg" aria-label="Day">
              {days.map((d) => (
                <Link key={d} href={path(persona, d)} className={d === day ? 'on' : ''}>{formatDay(d)}</Link>
              ))}
            </nav>
            <ThemeToggle />
          </div>
        ) : (
          <nav className="nav">
            {landing ? (
              <>
                <a className="navlink" href="#walkthrough">Walkthrough</a>
                <a className="navlink" href="#samples">Sample briefs</a>
                <a className="navlink" href="#delivery">Email &amp; WhatsApp</a>
                <a className="navlink" href="#how">How it works</a>
              </>
            ) : (
              <Link className="navlink" href="/about">About this prototype</Link>
            )}
            <ThemeToggle />
            <AuthNav />
          </nav>
        )}
      </div>
    </header>
  );
}

export function SampleBanner() {
  if (!meta.sample) return null;
  return <p className="banner">Sample data: made-up companies and links, shown until the real two-day news replay is loaded.</p>;
}

export function Footer() {
  return (
    <footer className="foot wrap wide">
      Précis prototype · replay of {days.map(formatDay).join(' and ')} · <Link href="/about">what’s real and what’s mocked</Link> · <Link href="/privacy">privacy</Link>
    </footer>
  );
}
