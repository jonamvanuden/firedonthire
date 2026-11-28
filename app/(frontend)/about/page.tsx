import type { Metadata } from "next";
import ContactLink from "@/components/ContactLink";
import { ArrowRight } from "@/components/icons";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <section className="container page narrow">
      <h1 className="page-title">About FireDontHire</h1>
      <p className="lead">
        FireDontHire is a blog and consulting brand focused on practical AI, automation, and modern
        workflows for companies.
      </p>
      <p>
        The name says it: before you open another position, check whether a well-built system can
        do the job. Most teams are buried in repetitive work that AI agents can now handle reliably
        — freeing people for the work that actually needs them.
      </p>
      <p>
        I’m an engineer and all-round developer who builds agentic systems in production. On this
        blog I share what works, what doesn’t, and how to make the call for your own business.
      </p>
      <ContactLink cta="about_work_with_me" className="btn btn-primary btn-lg">
        Work With Me <ArrowRight />
      </ContactLink>
    </section>
  );
}
