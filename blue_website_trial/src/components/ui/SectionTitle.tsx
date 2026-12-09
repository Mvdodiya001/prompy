"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const SectionTitle = ({
  title,
  description,
  href,
  label = "View all",
}: {
  title: string;
  description?: string;
  href?: string;
  label?: string;
}) => (
  <div className="section-heading">
    <div>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
    {href && (
      <Link href={href} className="text-link">
        {label}
        <ArrowUpRight size={16} />
      </Link>
    )}
  </div>
);
