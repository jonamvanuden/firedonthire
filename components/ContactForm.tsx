"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { submitLead, type LeadState } from "@/app/(frontend)/actions";
import { getFirstTouch, getVisitorId } from "@/lib/track-client";
import { ArrowRight } from "./icons";

const initial: LeadState = { ok: false, error: null };

export default function ContactForm({ from, n, v }: { from?: string; n?: string; v?: string }) {
  const [state, formAction, pending] = useActionState(submitLead, initial);
  const [attr, setAttr] = useState<Record<string, string | undefined>>({});

  // First-touch attribution is only available when the visitor consented to analytics.
  useEffect(() => {
    const ft = getFirstTouch();
    setAttr({
      visitorId: getVisitorId(),
      ft_utmSource: ft.utmSource,
      ft_utmMedium: ft.utmMedium,
      ft_utmCampaign: ft.utmCampaign,
      ft_utmContent: ft.utmContent,
      ft_referrer: ft.referrer,
      ft_landingPage: ft.landingPage,
    });
  }, []);

  if (state.ok) {
    return (
      <div className="card contact-form contact-done">
        <h2>Thanks — message received! 🔥</h2>
        <p>I’ll get back to you within 1–2 business days. In the meantime, have a look at the latest articles.</p>
        <Link href="/blog" className="btn btn-outline">
          Browse articles
        </Link>
      </div>
    );
  }

  return (
    <form className="card contact-form" action={formAction}>
      <input type="hidden" name="from" value={from ?? ""} />
      <input type="hidden" name="n" value={n ?? ""} />
      <input type="hidden" name="v" value={v ?? ""} />
      {Object.entries(attr).map(([k, val]) => (val ? <input key={k} type="hidden" name={k} value={val} /> : null))}
      {/* honeypot */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden />

      <div className="form-row">
        <label>
          Name
          <input name="name" required autoComplete="name" />
        </label>
        <label>
          Work email
          <input name="email" type="email" required autoComplete="email" />
        </label>
      </div>
      <div className="form-row">
        <label>
          Company <span className="muted">(optional)</span>
          <input name="company" autoComplete="organization" />
        </label>
        <label>
          Team size
          <select name="teamSize" defaultValue="">
            <option value="" disabled>
              Select…
            </option>
            <option>1-10</option>
            <option>11-50</option>
            <option>51-200</option>
            <option>200+</option>
          </select>
        </label>
      </div>
      <label>
        Budget <span className="muted">(optional)</span>
        <select name="budget" defaultValue="">
          <option value="">Prefer not to say</option>
          <option>{"< €5k"}</option>
          <option>€5k–15k</option>
          <option>€15k–50k</option>
          <option>€50k+</option>
          <option>Not sure yet</option>
        </select>
      </label>
      <label>
        What would you like to automate?
        <textarea
          name="message"
          rows={5}
          required
          minLength={10}
          placeholder="e.g. Our support team answers the same 30 questions every day…"
        />
      </label>
      <label className="checkbox">
        <input type="checkbox" name="privacy" required />
        <span>
          I agree that my details are used to answer my inquiry. See the{" "}
          <Link href="/privacy" target="_blank">
            privacy policy
          </Link>
          .
        </span>
      </label>

      {state.error && <p className="form-msg error">{state.error}</p>}

      <button className="btn btn-primary btn-lg" disabled={pending}>
        {pending ? "Sending…" : "Send inquiry"} <ArrowRight />
      </button>
    </form>
  );
}
