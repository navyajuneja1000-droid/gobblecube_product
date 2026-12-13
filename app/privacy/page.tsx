import type { Metadata } from 'next';
import Logo from '@/components/Logo';
import { CONSENT_VERSION } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Privacy · GOAT Growth Lab' };

export default function Page() {
  return (
    <main className="narrow" style={{ paddingBottom: 40 }}>
      <header className="topbar"><Logo /></header>
      <h1>Privacy and consent</h1>
      <p className="muted small">Consent version {CONSENT_VERSION}</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your answers in the shopper study: which listing you picked, your reasons, a price rating, one comprehension answer, optional comments, and how long you took to choose.</li>
        <li>Two optional profile answers: main hair concern and whether you know GOAT.</li>
        <li>In GOAT Decode: which common questions are opened, and the text of typed questions only when no approved answer exists, so the brand can fill gaps.</li>
      </ul>
      <h2>What we do not collect</h2>
      <p>No name, email, phone number, account, payment details or location. Your session is a random code. We do not use advertising or tracking cookies. The brand workspace uses one sign-in cookie for the brand team only.</p>
      <h2>Who sees it</h2>
      <p>Only the signed-in brand team, as counts and anonymous responses. It is used to improve how the product is listed and explained.</p>
      <h2>Deleting your answers</h2>
      <p>At the end of the study, use &ldquo;Delete my answers&rdquo;. It works from the same browser. The brand team can also delete any single response.</p>
      <h2>This is a prototype</h2>
      <p>GOAT Growth Lab is a research prototype built for a case study. It is not operated by, or connected to, GOAT or any quick-commerce platform.</p>
    </main>
  );
}
