"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";

import { SearchBox } from "@/components/search/SearchBox";

export function Header({ savedCount }: { savedCount: number }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const links = [
    ["Explore", "/explore"],
    ["Prompts", "/prompts"],
    ["Skills", "/skills"],
    ["Workflows", "/workflows"],
    ["Collections", "/collections"],
  ];
  return (
    <>
      <header className="site-header">
        <div className="nav-inner">
          <Link className="brand" href="/" onClick={() => setOpen(false)}>
            <span className="brand-seal">
              A<span>✳</span>
            </span>
            <span>
              ATELIER <i>AI</i>
            </span>
          </Link>
          <nav
            className={"nav-links " + (open ? "open" : "")}
            aria-label="Main navigation"
          >
            {links.map(([label, path]) => (
              <Link key={path} href={path} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
            <Link
              className="mobile-only"
              href="/creators"
              onClick={() => setOpen(false)}
            >
              Creators
            </Link>
            <Link
              className="mobile-only"
              href="/dashboard"
              onClick={() => setOpen(false)}
            >
              Dashboard
            </Link>
          </nav>
          <div className="nav-actions">
            <button
              className="icon-button search-trigger"
              aria-label="Open search"
              onClick={() => setSearch(true)}
            >
              <Search size={19} />
            </button>
            <Link href="/dashboard" className="login-link">
              My space
              {savedCount > 0 && (
                <span className="nav-count">{savedCount}</span>
              )}
            </Link>
            <Link href="/submit" className="button button-small">
              Submit resource <ArrowUpRight size={15} />
            </Link>
            <button
              className="icon-button menu-trigger"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </header>
      {search && (
        <div className="modal-backdrop" onMouseDown={() => setSearch(false)}>
          <div
            className="search-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Search marketplace"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              className="icon-button modal-close"
              aria-label="Close search"
              onClick={() => setSearch(false)}
            >
              <X />
            </button>
            <h2>What will you make next?</h2>
            <SearchBox />
            <p>Try “research”, “writing”, “automation” or “code review”.</p>
          </div>
        </div>
      )}
    </>
  );
}
