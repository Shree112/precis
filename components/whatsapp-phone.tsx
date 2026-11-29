import Link from 'next/link';

/** Message text with WhatsApp-style formatting: bold header and headline lines, blue links that open in-app. */
function Body({ text, base }: { text: string; base: string }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, li) => {
        const bold = li === 0 || /^\d+\)\s/.test(line);
        const parts = line.split(/(https?:\/\/\S+)/g).map((p, i) => {
          if (!/^https?:\/\//.test(p)) return <span key={i}>{p}</span>;
          const local = p.startsWith(base) ? p.slice(base.length) : p;
          return <a key={i} href={local}>{p.replace(/^https?:\/\//, '')}</a>;
        });
        return <span key={li} className={bold ? 'wa-b' : undefined}>{parts}{li < lines.length - 1 ? '\n' : ''}</span>;
      })}
    </>
  );
}

const Icon = {
  back: <svg viewBox="0 0 12 20" width="11" height="19"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  video: <svg viewBox="0 0 26 18" width="25" height="17"><rect x="1" y="2" width="16" height="14" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m18 7 6-3.5v11L18 11z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>,
  call: <svg viewBox="0 0 20 20" width="19" height="19"><path d="M5.6 1.8 8 5.9c.3.6.2 1.3-.3 1.7L6.4 8.8a10.4 10.4 0 0 0 4.8 4.8l1.2-1.3c.4-.5 1.1-.6 1.7-.3l4.1 2.4c.6.3.8 1 .5 1.6l-1 1.8c-.5.9-1.5 1.3-2.5 1.1C8.7 17.6 2.4 11.3 1.1 4.8.9 3.8 1.3 2.8 2.2 2.3l1.8-1c.6-.3 1.3-.1 1.6.5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>,
  tick: <svg viewBox="0 0 24 24" width="15" height="15" aria-label="Verified business"><path fill="#25d366" d="m12 1 2.6 2.1 3.3-.3.9 3.2 2.9 1.6-1.3 3.1 1.3 3.1-2.9 1.6-.9 3.2-3.3-.3L12 23l-2.6-2.1-3.3.3-.9-3.2-2.9-1.6 1.3-3.1-1.3-3.1 2.9-1.6.9-3.2 3.3.3z" /><path d="m7.8 12.2 2.8 2.8 5.6-5.8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  open: <svg viewBox="0 0 16 16" width="14" height="14"><path d="M9 2h5v5M14 2 7 9M12 10v3.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5H6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  reply: <svg viewBox="0 0 16 16" width="14" height="14"><path d="M6 3 2 7l4 4M2 7h7a5 5 0 0 1 5 5v1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  plus: <svg viewBox="0 0 20 20" width="22" height="22"><path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>,
  cam: <svg viewBox="0 0 24 20" width="23" height="19"><path d="M3 5h4l2-2.5h6L17 5h4a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 21 18H3a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 3 5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="12" cy="11" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>,
  mic: <svg viewBox="0 0 16 22" width="15" height="21"><rect x="4" y="1" width="8" height="13" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M1 10a7 7 0 0 0 14 0M8 17v4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
};

/** iPhone-style WhatsApp chat showing the single 7:00 template message from Précis. */
export function WhatsAppPhone({ text, base, openHref, compact = false }: { text: string; base: string; openHref: string; compact?: boolean }) {
  return (
    <div className={`wa-phone${compact ? ' compact' : ''}`} aria-label="WhatsApp message preview">
      <div className="wa-screen">
        <div className="wa-status"><span>7:00</span><i className="wa-island" /><span className="wa-sys" aria-hidden="true">
          <svg viewBox="0 0 18 12" width="17" height="11"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
          <svg viewBox="0 0 16 12" width="15" height="11"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.4 6.8a6.6 6.6 0 0 1 9.2 0l-1.4 1.4a4.6 4.6 0 0 0-6.4 0zM1 4.4a10 10 0 0 1 14 0l-1.4 1.4a8 8 0 0 0-11.2 0z" /></svg>
          <svg viewBox="0 0 27 12" width="25" height="12"><rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".45" /><rect x="2" y="2" width="17" height="8" rx="2" /><rect x="24" y="4" width="2" height="4" rx="1" opacity=".45" /></svg>
        </span></div>
        <div className="wa-head">
          <span className="wa-blue">{Icon.back}</span>
          <span className="wa-avatar"><svg viewBox="0 0 32 32" width="34" height="34"><rect width="32" height="32" rx="16" fill="#0f0f10" /><rect x="9" y="9.5" width="14" height="2.6" rx="1.3" fill="#f4f2f8" /><rect x="9" y="14.7" width="9.5" height="2.6" rx="1.3" fill="#f4f2f8" /><rect x="9" y="19.9" width="5" height="2.6" rx="1.3" fill="#f4f2f8" /><circle cx="18" cy="21.2" r="1.9" fill="#d51254" /></svg></span>
          <span className="wa-who"><b>Précis {Icon.tick}</b><small>Business account</small></span>
          <span className="wa-blue wa-actions">{Icon.video}{Icon.call}</span>
        </div>
        <div className="wa-chat">
          <span className="wa-chip">Today</span>
          <p className="wa-notice">🔒 This business uses a secure service from Meta to manage this chat. Tap to learn more.</p>
          <div className="wa-bubble">
            <Body text={text} base={base} />
            <span className="wa-time">7:00 am</span>
          </div>
          <Link className="wa-btn" href={openHref}>{Icon.open} Open full brief</Link>
          <span className="wa-btn">{Icon.reply} Pause updates</span>
        </div>
        <div className="wa-compose"><span className="wa-blue">{Icon.plus}</span><span className="wa-input" /><span className="wa-blue">{Icon.cam}</span><span className="wa-blue">{Icon.mic}</span></div>
        <i className="wa-home" />
      </div>
    </div>
  );
}
