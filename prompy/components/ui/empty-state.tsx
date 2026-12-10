import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";

export function EmptyState({
  title,
  description,
  href,
  action,
}: {
  title: string;
  description: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="empty-state">
      <Compass size={31} strokeWidth={1.4} />
      <h3>{title}</h3>
      <p>{description}</p>
      {href && action && (
        <Link href={href} className="button button-dark">
          {action}
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}
