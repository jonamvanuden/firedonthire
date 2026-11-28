"use client";

import Link from "next/link";
import "./ideas-board.css";

/** Extra links in the Payload admin sidebar. */
export default function AdminNavLinks() {
  return (
    <nav className="fdh-nav-links" aria-label="FireDontHire tools">
      <Link href="/admin/ideas-board" className="fdh-nav-link">
        💡 Ideas board
      </Link>
      <Link href="/dashboard" className="fdh-nav-link">
        📊 Marketing dashboard
      </Link>
    </nav>
  );
}
