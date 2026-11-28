import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = { title: "Contact" };

type Props = { searchParams: Promise<{ from?: string; n?: string; v?: string }> };

export default async function ContactPage({ searchParams }: Props) {
  const { from, n, v } = await searchParams;
  return (
    <section className="container page contact-grid">
      <div>
        <h1 className="page-title">Let’s talk</h1>
        <p className="lead">
          Tell me what’s eating your team’s time. I’ll tell you honestly whether AI can take it over — and what it
          would take.
        </p>
        <ul className="contact-points">
          <li>Free 30-minute intro call</li>
          <li>Concrete automation ideas for your team</li>
          <li>Honest estimate of cost and savings</li>
        </ul>
      </div>
      <ContactForm from={from} n={n} v={v} />
    </section>
  );
}
