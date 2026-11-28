import type { ArtVariant } from "../lib/content";

export type Section = { heading?: string; paragraphs: string[] };

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  date: string; // ISO
  readTime: number; // minutes
  art: ArtVariant;
  narrative: string; // narrative slug
  body: Section[];
};

/** Starter articles, inserted by `npm run seed`. */
export const posts: Post[] = [
  {
    slug: "from-task-automation-to-real-ai-employees",
    title: "From Task Automation to Real AI Employees",
    excerpt:
      "How agentic systems can take over repetitive work and create real leverage for your business.",
    category: "Tech",
    tags: ["ai-agents", "automation", "hiring"],
    date: "2026-11-27",
    readTime: 8,
    art: "agents",
    narrative: "cost-savings",
    body: [
      {
        paragraphs: [
          "For years, automation meant scripts and Zapier chains: if this happens, do that. Useful, but brittle. The moment a case didn't fit the rule, a human had to step in.",
          "Agentic systems change that. Instead of hard-coding every step, you give a model a goal, a set of tools and clear boundaries — and it figures out the steps itself.",
        ],
      },
      {
        heading: "What makes an \"AI employee\" different",
        paragraphs: [
          "An AI employee owns an outcome, not a single task. It reads the incoming request, gathers context from your systems, decides what to do, acts, and reports back. When it's unsure, it escalates instead of guessing.",
          "That last part is what makes it trustworthy. A good agent knows its limits and hands off to a human with everything already prepared.",
        ],
      },
      {
        heading: "Where to start",
        paragraphs: [
          "Pick work that is high-volume, rule-heavy and annoying: inbox triage, lead qualification, invoice matching, first-line support. Measure how long it takes today, then let an agent run it in shadow mode next to a person for two weeks.",
          "If the agent matches the human on quality, you've just freed up a role — without hiring.",
        ],
      },
    ],
  },
  {
    slug: "building-a-practical-agent-workflow",
    title: "Building a Practical Agent Workflow",
    excerpt:
      "A step-by-step look at how to design, run, and improve a reliable agent workflow.",
    category: "Tech",
    tags: ["ai-agents", "workflows", "how-to"],
    date: "2026-11-24",
    readTime: 10,
    art: "workflow",
    narrative: "speed",
    body: [
      {
        paragraphs: [
          "Most agent projects fail not because the model is bad, but because the workflow around it is vague. Reliability comes from structure.",
        ],
      },
      {
        heading: "1. Design: define the loop",
        paragraphs: [
          "Write down the trigger, the inputs, the tools the agent may use, the expected output and the escalation path. If you can't describe it on one page, it's too big — split it.",
        ],
      },
      {
        heading: "2. Run: keep humans in the loop at first",
        paragraphs: [
          "Start with approval steps on every external action. Log every decision the agent makes, including the reasoning and the tool calls.",
        ],
      },
      {
        heading: "3. Check: evaluate with real cases",
        paragraphs: [
          "Collect 50–100 real examples and grade the agent's output against what a human would have done. This becomes your regression suite.",
        ],
      },
      {
        heading: "4. Improve: tighten, then remove approvals",
        paragraphs: [
          "Fix the failure patterns with better prompts, better tools or narrower scope. Once a step passes consistently, remove its approval gate. Repeat.",
        ],
      },
    ],
  },
  {
    slug: "why-hire-more-people-isnt-always-the-answer",
    title: "Why “Hire More People” Isn’t Always the Answer",
    excerpt:
      "When to automate, when to augment, and how to make the right call for your team and business.",
    category: "Business",
    tags: ["hiring", "strategy", "costs"],
    date: "2026-11-20",
    readTime: 7,
    art: "strategy",
    narrative: "fewer-people",
    body: [
      {
        paragraphs: [
          "When work piles up, the reflex is to open a new position. But every hire adds onboarding, management overhead and fixed cost — and it takes months before they're productive.",
        ],
      },
      {
        heading: "Automate, augment or hire?",
        paragraphs: [
          "Automate when the work is repetitive and the rules are clear. Augment when the work needs judgment but a lot of prep and follow-up around it can be handled by AI. Hire when the job is about relationships, taste or accountability that you can't delegate to a system.",
        ],
      },
      {
        heading: "Making the call",
        paragraphs: [
          "Before the next job ad goes out, list the tasks that role would do in a typical week. Mark each one: automate, augment or human. If more than half lands in the first two columns, you don't need a hire — you need a system.",
        ],
      },
    ],
  },
];
