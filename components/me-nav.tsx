import Link from 'next/link';
import { Logo } from '@/components/logo';
import { days, formatDay } from '@/lib/data';
import { ThemeToggle } from './theme-toggle';

/** Header for a signed-in reader: day switch, views of their brief, profile, sign out. */
export function MeNav({ day, view }: { day: string; view: 'brief' | 'email' | 'whatsapp' }) {
  const base = view === 'brief' ? '/me' : `/me/${view}`;
  return (
    <header className="top">
      <div className="wrap">
        <Link href="/" className="logo"><Logo /></Link>
        <div className="row">
          {view !== 'brief' && (
            <nav className="seg" aria-label="Day">
              {days.map((d) => <Link key={d} href={`${base}?day=${d}`} className={d === day ? 'on' : ''}>{formatDay(d)}</Link>)}
            </nav>
          )}
          <nav className="seg" aria-label="View">
            <Link href={`/me?day=${day}`} className={view === 'brief' ? 'on' : ''}>Brief</Link>
            <Link href={`/me/email?day=${day}`} className={view === 'email' ? 'on' : ''}>Email</Link>
            <Link href={`/me/whatsapp?day=${day}`} className={view === 'whatsapp' ? 'on' : ''}>WhatsApp</Link>
          </nav>
          <ThemeToggle />
          <Link className="btn ghost" href="/onboarding">Profile</Link>
          <form action="/auth/signout" method="post"><button className="btn ghost">Sign out</button></form>
        </div>
      </div>
    </header>
  );
}
