import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="wrap stack" style={{ paddingTop: 60 }}>
      <h1>Not in this replay</h1>
      <p className="muted">That page or story isn’t part of the two replayed days.</p>
      <p><Link className="btn primary" href="/">Back to Précis</Link></p>
    </main>
  );
}
