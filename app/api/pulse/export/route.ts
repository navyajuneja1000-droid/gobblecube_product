import { handler, fail, isBrand } from '@/lib/http';
import { exportRows } from '@/lib/pulse';
import { getStudy } from '@/lib/catalog';

function cell(v: unknown) {
  if (v == null) return '';
  let s = v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // block spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const GET = handler(async (req: Request) => {
  if (!(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  const u = new URL(req.url);
  const study = u.searchParams.get('study') || '';
  if (!getStudy(study)) return fail(404, 'no_study', 'Unknown study.');
  const demo = u.searchParams.get('mode') === 'demo';
  const rows = await exportRows(study, demo);
  const cols = ['session_id', 'study_id', 'arm', 'choice', 'chose_goat', 'choice_reasons', 'goat_barriers', 'value_rating', 'clarity_answer', 'clarity_correct', 'open_feedback', 'time_to_choice_ms', 'pack_factors', 'fallback_choice', 'concern', 'familiarity', 'consent_version', 'is_demo', 'created_at'];
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => cell((r as Record<string, unknown>)[c])).join(','))].join('\n');
  return new Response('﻿' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${study}-${demo ? 'DEMO' : 'live'}-responses.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});
