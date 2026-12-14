import { randomInt } from 'crypto';
import { getStudy, goatListings, type Study, type Listing } from './catalog';
import { hashToken, safeEqual } from './security';
import { db } from './db';

export function randomArm(): 'A' | 'B' {
  return randomInt(2) === 0 ? 'A' : 'B';
}

export function shuffledOrder(study: Study, arm: string): string[] {
  const ids = [...goatListings(study, arm).map((l) => l.id), ...study.peers.map((p) => p.id)];
  for (let i = ids.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

export function buildShelf(study: Study, arm: string, order: string[]): Listing[] {
  const all = [...goatListings(study, arm), ...study.peers];
  return order.map((id) => all.find((l) => l.id === id)).filter(Boolean) as Listing[];
}

export type ParticipantRow = {
  id: string; token_hash: string; study_id: string; arm: string; product_order: string[];
  status: string; is_demo: boolean;
};

export async function authParticipant(sessionId: unknown, token: unknown) {
  if (typeof sessionId !== 'string' || typeof token !== 'string' || sessionId.length > 64 || token.length > 128) return null;
  const s = await db();
  const rows = await s<ParticipantRow[]>`select id, token_hash, study_id, arm, product_order, status, is_demo from participants where id = ${sessionId}`;
  const p = rows[0];
  if (!p || !safeEqual(p.token_hash, hashToken(token))) return null;
  const study = getStudy(p.study_id);
  if (!study) return null;
  return { p, study };
}

export async function studyStatus(studyId: string) {
  const s = await db();
  const r = await s<{ status: string }[]>`select status from study_state where study_id = ${studyId}`;
  return r[0]?.status ?? 'active';
}
