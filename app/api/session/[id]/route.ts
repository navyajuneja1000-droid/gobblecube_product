import { handler, json, fail } from '@/lib/http';
import { authParticipant, buildShelf } from '@/lib/participant';
import { db } from '@/lib/db';

export const GET = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const token = req.headers.get('x-session-token');
  const a = await authParticipant(id, token);
  if (!a) return fail(404, 'no_session', 'Session not found.');
  const s = await db();
  const r = await s`select choice from responses where session_id = ${id}`;
  return json({
    studyId: a.study.id,
    status: a.p.status,
    completed: r.length > 0,
    shelf: buildShelf(a.study, a.p.arm, a.p.product_order),
  });
});
