import { Footer, TopBar } from '@/components/ui';

export const metadata = { title: 'Privacy · Précis' };

export default function Privacy() {
  return (
    <>
      <TopBar />
      <main className="wrap stack" style={{ paddingTop: 48, gap: 18 }}>
        <span className="eyebrow">Privacy</span>
        <h1>What Précis keeps, and why</h1>
        <p>Précis is a prototype built for a Media.net product case study. It keeps only what it needs to build your morning brief.</p>
        <h2>What we store</h2>
        <p>If you sign in, with Google or with email, we store your email address and the profile you confirm in setup: your designation, type of company, sectors, watchlist, news types, reading time and WhatsApp preference. We also store the briefs built for you and the stories you mark Useful or Not for me. From Google we receive only your name, email address and profile picture.</p>
        <h2>How it is used</h2>
        <p>Only to choose and rank the stories in your brief, and to send it to you if you ask. We do not sell or share your data, and we do not use it for advertising.</p>
        <h2>Where it lives</h2>
        <p>In a Supabase database (Sydney region) protected by row-level security, so each account can read only its own rows. The site is hosted on Vercel. Story summaries are written by AI models from public news sources.</p>
        <h2>Deleting your data</h2>
        <p>Email the address on the Google sign-in screen and we will delete your account and everything linked to it.</p>
        <p className="small muted">Last updated 29 November 2026.</p>
      </main>
      <Footer />
    </>
  );
}
