"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function NotFound() {
  return (
    <div className="page-wrap not-found">
      <span className="small-label">A MISSING PAGE</span>
      <h1>Even the finest atlas has a blank page.</h1>
      <p>This address is not in the archive.</p>
      <Link className="button" href="/explore">
        Explore resources <ArrowRight size={16} />
      </Link>
    </div>
  );
}
