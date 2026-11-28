import type { Metadata } from "next";
import CookieSettingsLink from "@/components/CookieSettingsLink";

export const metadata: Metadata = { title: "Privacy policy" };

/**
 * TEMPLATE — describes what this codebase actually does. Fill in the [placeholders]
 * and have it checked (e.g. by a lawyer or a generator like eRecht24) before going live.
 */
export default function PrivacyPage() {
  return (
    <section className="container page narrow legal">
      <h1 className="page-title">Privacy policy</h1>
      <p className="muted">Last updated: [date]</p>

      <h2>1. Controller</h2>
      <p>[Your name / company, address, email] — see Imprint.</p>

      <h2>2. Hosting &amp; server logs</h2>
      <p>
        This site is hosted on [hosting provider, location]. Our web server may process your IP address
        technically to deliver the site (Art. 6(1)(f) GDPR). [State whether/for how long server logs are kept.]
      </p>

      <h2>3. Anonymous statistics (no cookies)</h2>
      <p>
        We count page views, reading time, scroll depth and button clicks on our own server. For this we do not set
        cookies, do not store your IP address or browser identifier, and do not build profiles. Recorded are: page
        path, the article and topic shown, campaign parameters in the link (utm_*), the referring website’s domain and
        a coarse device type (mobile/tablet/desktop). Legal basis: Art. 6(1)(f) GDPR (legitimate interest in
        improving our content). Data is deleted after 13 months.
      </p>

      <h2>4. Analytics with your consent</h2>
      <p>
        If you allow “Analytics” in the privacy settings, we additionally store a random pseudonymous ID in your
        browser’s local storage, a session ID and the campaign you first arrived from. This lets us see which
        articles lead to inquiries. Legal basis: § 25(1) TDDDG and Art. 6(1)(a) GDPR. You can withdraw consent at
        any time via <CookieSettingsLink />.
      </p>

      <h2>5. LinkedIn Insight Tag (only with consent)</h2>
      <p>
        If you allow “Marketing”, we load the LinkedIn Insight Tag of LinkedIn Ireland Unlimited Company to measure
        our LinkedIn campaigns. Data may be transferred to the USA (EU-US Data Privacy Framework). Legal basis: § 25(1)
        TDDDG, Art. 6(1)(a) GDPR.
      </p>

      <h2>6. Contact form</h2>
      <p>
        When you send an inquiry we store your name, email, company, team size, budget, message and which page you
        contacted us from, to respond and for our sales process (Art. 6(1)(b) GDPR). We delete inquiries
        [24 months] after the last contact unless legal retention periods apply.
      </p>

      <h2>7. Comments, likes and social sign-in</h2>
      <p>
        To like or comment you can sign in with Google, LinkedIn, X, Facebook or Apple. We receive your name, profile picture and
        an account identifier from the provider and store them with your comments and likes (Art. 6(1)(b) GDPR). A
        session cookie keeps you signed in. Profile pictures are loaded from the provider’s servers. You can delete
        your own comments at any time.
      </p>

      <h2>8. Newsletter</h2>
      <p>
        If you subscribe, we store your email address, the time of your consent and the page you signed up on, to send
        you new articles (Art. 6(1)(a) GDPR). You can unsubscribe at any time; we then delete your address.
        [Add your email provider and the double opt-in confirmation once connected.]
      </p>

      <h2>9. Fonts</h2>
      <p>Fonts are hosted on our own server; no connection to Google is made.</p>

      <h2 id="delete-data">10. Delete your data</h2>
      <p>
        You can delete your own comments at any time on the article page. To delete all data we hold about you —
        your comments, likes, sign-in details (from Google, Facebook, LinkedIn or X), newsletter subscription or
        contact inquiry — email{" "}
        <a href="mailto:che.firedonthire@gmail.com?subject=Delete%20my%20data">che.firedonthire@gmail.com</a> with the
        subject “Delete my data” and the email address or account you used. We delete everything within 30 days and
        confirm by email. If you signed in with Facebook, you can also remove FireDontHire under Facebook → Settings →
        Apps and Websites.
      </p>

      <h2>11. Your rights</h2>
      <p>
        You have the right to access, rectification, erasure, restriction, data portability and objection (Art. 15–21
        GDPR), and to lodge a complaint with a supervisory authority. Contact: che.firedonthire@gmail.com.
      </p>
    </section>
  );
}
