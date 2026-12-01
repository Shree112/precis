/** Time zones a reader can pick for delivery, shown as GMT offsets. Their own detected zone is always added. */
const ZONES: [string, string][] = [
  ['Pacific/Honolulu', 'Honolulu'],
  ['America/Los_Angeles', 'Los Angeles, San Francisco'],
  ['America/Denver', 'Denver'],
  ['America/Chicago', 'Chicago'],
  ['America/New_York', 'New York, Toronto'],
  ['America/Sao_Paulo', 'São Paulo'],
  ['UTC', 'UTC'],
  ['Europe/London', 'London'],
  ['Europe/Paris', 'Paris, Berlin, Amsterdam'],
  ['Africa/Johannesburg', 'Johannesburg'],
  ['Africa/Lagos', 'Lagos'],
  ['Africa/Nairobi', 'Nairobi'],
  ['Europe/Moscow', 'Moscow'],
  ['Asia/Riyadh', 'Riyadh'],
  ['Asia/Dubai', 'Dubai, Abu Dhabi'],
  ['Asia/Karachi', 'Karachi'],
  ['Asia/Kolkata', 'India'],
  ['Asia/Kathmandu', 'Kathmandu'],
  ['Asia/Dhaka', 'Dhaka'],
  ['Asia/Bangkok', 'Bangkok, Jakarta'],
  ['Asia/Singapore', 'Singapore, Kuala Lumpur'],
  ['Asia/Hong_Kong', 'Hong Kong'],
  ['Asia/Shanghai', 'Beijing, Shanghai'],
  ['Asia/Manila', 'Manila'],
  ['Asia/Tokyo', 'Tokyo'],
  ['Asia/Seoul', 'Seoul'],
  ['Australia/Sydney', 'Sydney, Melbourne'],
  ['Pacific/Auckland', 'Auckland'],
];

/** Old names some browsers still report (Chrome often says Asia/Calcutta). */
const ALIASES: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Dacca': 'Asia/Dhaka', 'Europe/Kiev': 'Europe/Kyiv', 'Etc/UTC': 'UTC', 'Etc/GMT': 'UTC', 'GMT': 'UTC', 'Universal': 'UTC', 'Zulu': 'UTC',
  'Australia/ACT': 'Australia/Sydney', 'Australia/NSW': 'Australia/Sydney', 'US/Eastern': 'America/New_York', 'US/Pacific': 'America/Los_Angeles', 'US/Central': 'America/Chicago',
};
export const canonicalZone = (z: string | null | undefined): string => (z ? ALIASES[z] ?? z : '');

/** Minutes east of GMT for a zone right now (handles daylight saving). */
export function offsetMinutes(zone: string, at = new Date()): number {
  try {
    const name = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
    const m = name.match(/GMT([+-])(\d{1,2}):?(\d{2})?/);
    if (!m) return 0;
    return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
  } catch { return 0; }
}

export function gmtLabel(zone: string): string {
  const o = offsetMinutes(zone);
  if (!o) return 'GMT';
  const a = Math.abs(o);
  return `GMT${o < 0 ? '−' : '+'}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}`;
}

const cityOf = (zone: string) => ZONES.find(([z]) => z === zone)?.[1] ?? zone.split('/').pop()!.replace(/_/g, ' ');

/** "GMT+5:30 · India" */
export const zoneLabel = (zone: string) => `${gmtLabel(zone)} · ${cityOf(zone)}`;

/** Options for the picker, sorted by offset, with the reader's own zone included. */
export function zoneOptions(...extra: (string | undefined | null)[]): { value: string; label: string }[] {
  const all = new Map<string, string>(ZONES);
  for (const raw of extra) { const z = canonicalZone(raw); if (z && !all.has(z)) { try { new Intl.DateTimeFormat('en', { timeZone: z }); all.set(z, cityOf(z)); } catch { /* not a real zone */ } } }
  return [...all.keys()].sort((a, b) => offsetMinutes(a) - offsetMinutes(b) || cityOf(a).localeCompare(cityOf(b))).map((z) => ({ value: z, label: zoneLabel(z) }));
}

/** "07:00" -> "7:00 am", "19:30" -> "7:30 pm" */
export function timeLabel(t: string | null | undefined): string {
  const [h, m] = String(t || '07:00').split(':').map(Number);
  if (Number.isNaN(h)) return '7:00 am';
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** Accepts "HH:MM" (24-hour) only. */
export const validTime = (t: unknown): string | null => {
  const m = String(t ?? '').match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  return m ? `${m[1]}:${m[2]}` : null;
};

/** The current wall-clock time ("HH:MM") in a time zone, for "sent at" lines. */
export function nowIn(zone: string, at = new Date()): string {
  const z = canonicalZone(zone) || 'Asia/Kolkata';
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
    const h = p.find((x) => x.type === 'hour')?.value ?? '07';
    const m = p.find((x) => x.type === 'minute')?.value ?? '00';
    return `${h}:${m}`;
  } catch { return '07:00'; }
}
