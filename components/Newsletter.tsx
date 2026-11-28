"use client";

import { useState, type FormEvent } from "react";
import { Mail } from "./icons";
import { pageContext } from "@/lib/track-client";

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, path: location.pathname, ...pageContext() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Sorry, that didn't work. Please try again later.");
      setStatus("done");
      setMessage("You're in! Watch your inbox.");
      setEmail("");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <section className="card side-card">
      <h2 className="side-title">
        <Mail className="accent" /> Get New Articles
      </h2>
      <p>Practical insights, tools, and ideas — straight to your inbox.</p>
      <form className="subscribe" onSubmit={onSubmit}>
        <input
          type="email"
          required
          placeholder="Your email address"
          aria-label="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="btn btn-primary" disabled={status === "loading"}>
          {status === "loading" ? "…" : "Subscribe"}
        </button>
      </form>
      {message && <p className={`form-msg ${status}`}>{message}</p>}
    </section>
  );
}
