import type { Metadata } from "next";

export const metadata: Metadata = { title: "Imprint" };

// TODO: Fill in your real details. A German “Impressum” (§ 5 DDG) is legally required.
export default function ImprintPage() {
  return (
    <section className="container page narrow legal">
      <h1 className="page-title">Imprint (Impressum)</h1>
      <p>
        <strong>[Your full name / company name]</strong>
        <br />
        [Street and number]
        <br />
        [Postcode, City]
        <br />
        Germany
      </p>
      <p>
        Email: [hello@firedonthire.com]
        <br />
        Phone: [+49 …]
      </p>
      <p>VAT ID (USt-IdNr.): [if applicable]</p>
      <p>Responsible for content (§ 18 Abs. 2 MStV): [Your name, address as above]</p>
      <p className="muted small">
        EU dispute resolution: we are not obliged or willing to take part in dispute resolution proceedings before a
        consumer arbitration board.
      </p>
    </section>
  );
}
