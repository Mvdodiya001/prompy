"use client";

import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Link className="brand" href="/">
            <span className="brand-seal">
              A<span>✳</span>
            </span>
            <span>
              ATELIER <i>AI</i>
            </span>
          </Link>
          <p>Discover the art of making AI more powerful.</p>
        </div>
        <div className="footer-links">
          <div>
            <strong>Marketplace</strong>
            <Link href="/explore">Explore all</Link>
            <Link href="/prompts">Prompts</Link>
            <Link href="/skills">Skills</Link>
            <Link href="/workflows">Workflows</Link>
          </div>
          <div>
            <strong>Community</strong>
            <Link href="/creators">Creators</Link>
            <Link href="/collections">Collections</Link>
            <Link href="/submit">Publish a resource</Link>
            <Link href="/dashboard/creator">Creator studio</Link>
          </div>
          <div>
            <strong>Your space</strong>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/dashboard/saved">Saved resources</Link>
            <Link href="/playground">Playground</Link>
            <a href="mailto:hello@atelierai.example">Contact</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Atelier AI · A frontend concept</span>
        <span>Made for curious minds and capable machines.</span>
      </div>
    </footer>
  );
}
