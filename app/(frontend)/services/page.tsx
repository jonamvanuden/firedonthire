import type { Metadata } from "next";
import ContactLink from "@/components/ContactLink";
import { ArrowRight, BarChart, Hierarchy, Layers, Robot } from "@/components/icons";

export const metadata: Metadata = { title: "Services" };

const services = [
  {
    Icon: BarChart,
    title: "Automation Audit",
    text: "We map your team’s recurring work and identify what to automate, what to augment, and what stays human — with a cost/benefit estimate for each.",
  },
  {
    Icon: Robot,
    title: "AI Agent Builds",
    text: "Custom agents that own an outcome end-to-end: inbox triage, lead qualification, support, back-office processing — integrated with your tools.",
  },
  {
    Icon: Layers,
    title: "Workflow Automation",
    text: "Reliable pipelines that connect your systems, with logging, human approval steps and monitoring built in from day one.",
  },
  {
    Icon: Hierarchy,
    title: "System Design & Advisory",
    text: "Architecture reviews and hands-on guidance for teams building AI into their own products and internal platforms.",
  },
];

export default function ServicesPage() {
  return (
    <section className="container page">
      <h1 className="page-title">Services</h1>
      <p className="lead">Get more done without growing headcount. Here’s how we can work together.</p>
      <div className="services">
        {services.map(({ Icon, title, text }) => (
          <div key={title} className="card service">
            <span className="topic-icon">
              <Icon />
            </span>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <ContactLink cta="services_book_call" className="btn btn-primary btn-lg">
        Book a free intro call <ArrowRight />
      </ContactLink>
    </section>
  );
}
