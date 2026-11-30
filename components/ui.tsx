import Link from 'next/link';
import { Logo } from '@/components/logo';
import { byline as bylineOf, days, formatDay, meta, personas } from '@/lib/data';
import { AuthNav } from './auth-nav';
import type { Story } from '@/lib/types';
import { LandingNav } from './landing-nav';
import { ThemeToggle } from './theme-toggle';
import type { Trust } from '@/lib/types';

export function TrustChip({ trust, count }: { trust: Trust; count?: number }) {
  return <span className={`chip ${trust}`}>{trust}{count && trust === 'Confirmed' ? ` · ${count}` : ''}</span>;
}

export function TopBar({ persona, day, path, landing, dayInHeader = true }: { persona?: string; day?: string; path?: (p: string, d: string) => string; landing?: boolean; dayInHeader?: boolean }) {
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
            {dayInHeader && (
              <nav className="seg" aria-label="Day">
                {days.map((d) => (
                  <Link key={d} href={path(persona, d)} className={d === day ? 'on' : ''}>{formatDay(d)}</Link>
                ))}
              </nav>
            )}
            <ThemeToggle />
          </div>
        ) : (
          <nav className="nav">
            {landing ? (
              <LandingNav />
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

/** "Mint · By Priya Sharma · +3 more outlets" under a story headline. */
export function Byline({ story }: { story: Story }) {
  const b = bylineOf(story);
  if (!b) return null;
  return (
    <p className="byline"><span className="o">{b.outlet}</span>{b.author && <span>By {b.author}</span>}{b.more > 0 && <span>+{b.more} more outlet{b.more > 1 ? 's' : ''}</span>}</p>
  );
}

/** News day switch, shown just above the reading-time buttons. On the first day it points to the next one. */
export function DaySwitch({ day, href }: { day: string; href: (d: string) => string }) {
  const next = days[days.indexOf(day) + 1];
  return (
    <div className="dayswitch">
      <nav className="seg" aria-label="News day">
        {days.map((d) => <Link key={d} href={href(d)} className={d === day ? 'on' : ''}>{formatDay(d)}</Link>)}
      </nav>
      {next && <span className="small muted">Then open <Link href={href(next)}>{formatDay(next)}</Link>: stories you’ve seen show only what changed.</span>}
    </div>
  );
}
