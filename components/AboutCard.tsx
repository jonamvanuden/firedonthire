import Link from "next/link";
import { ArrowRight, Flame } from "./icons";

export default function AboutCard() {
  return (
    <section className="card side-card">
      <h2 className="side-title">
        <Flame size={34} /> About FireDontHire
      </h2>
      <p>
        A blog and consulting brand focused on practical AI, automation, and modern workflows for
        companies.
      </p>
      <Link href="/about" className="btn btn-primary btn-sm" data-track-cta="about_learn_more">
        Learn More <ArrowRight />
      </Link>
    </section>
  );
}
