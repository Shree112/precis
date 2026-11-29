import { NextResponse } from 'next/server';
import { days, getBrief, personas } from '@/lib/data';

/** Short WhatsApp link: /w/m21 = Meera, day 2, story 1. Short links leave more of the 1,024 characters for news. */
export function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  return ctx.params.then(({ code }) => {
    const m = /^([a-z])(\d)(\d{1,2})$/.exec(code);
    const persona = m && personas.find((p) => p.id[0] === m[1]);
    const day = m && days[Number(m[2]) - 1];
    const item = persona && day ? getBrief(persona.id, day)?.items[Number(m![3]) - 1] : undefined;
    const target = item && persona ? `/s/${item.storyId}?u=${persona.id}` : '/';
    return NextResponse.redirect(new URL(target, req.url), 302);
  });
}
