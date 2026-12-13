import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import StudyFlow from './StudyFlow';
import { getStudy, CHOICE_REASONS, GOAT_BARRIERS, CONCERNS, FAMILIARITY, VALUE_SCALE, CONSENT_VERSION, STUDIES } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Shopper study · GOAT Growth Lab' };
export function generateStaticParams() { return STUDIES.map((s) => ({ study: s.id })); }
export const dynamicParams = false;

export default async function Page({ params }: { params: Promise<{ study: string }> }) {
  const { study: id } = await params;
  const study = getStudy(id);
  if (!study) notFound();
  return (
    <StudyFlow
      studyId={study.id}
      category={study.category}
      task={study.task}
      query={study.query}
      priceQuestion={study.priceQuestion}
      clarity={{ prompt: study.clarityQuestion.prompt, options: study.clarityQuestion.options }}
      concerns={[...CONCERNS]}
      familiarity={[...FAMILIARITY]}
      reasons={[...CHOICE_REASONS]}
      barriers={[...GOAT_BARRIERS]}
      scale={[...VALUE_SCALE]}
      consentVersion={CONSENT_VERSION}
      decodeProduct={study.decodeProduct}
      goatId={study.goat.id}
    />
  );
}
