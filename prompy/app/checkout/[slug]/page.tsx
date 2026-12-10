import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { getPrompt } from "@/lib/catalog";
import { formatPrice } from "@/lib/config";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const prompt = getPrompt(slug);
  if (!prompt || prompt.access !== "paid") notFound();
  return (
    <main className="site-shell standard-page checkout-page">
      <Link href={`/prompt/${slug}`} className="back-link">
        <ArrowLeft size={16} /> Back to preview
      </Link>
      <div className="checkout-grid">
        <section>
          <span className="eyebrow">
            PURCHASE & ACCESS / INTEGRATION BOUNDARY
          </span>
          <h1>
            Unlock {prompt.title}
            <em>.</em>
          </h1>
          <p>
            Demo price {formatPrice(prompt.priceMinor)}. A verified purchase
            would grant access to version {prompt.revision} of the full prompt
            for personal use and add it to your purchased library.
          </p>
          <div className="notice-panel">
            <LockKeyhole size={23} />
            <div>
              <h2>Checkout is not connected</h2>
              <p>
                No payment is collected and this page does not unlock the
                prompt. A payment provider, server-side confirmation, and
                entitlement checks are required before launch.
              </p>
            </div>
          </div>
          <Link href="/explore?access=free" className="button button-dark">
            Explore free prompts
          </Link>
        </section>
        <aside className="checkout-summary">
          <span className="eyebrow">ORDER PREVIEW</span>
          <h2>{prompt.title}</h2>
          <p>{prompt.description}</p>
          <div>
            <span>Prompt version {prompt.revision}</span>
            <b>{formatPrice(prompt.priceMinor)}</b>
          </div>
          <div>
            <span>Payment due today</span>
            <b>Not available</b>
          </div>
          <small>
            Sample listing and demo price. Seller onboarding, payouts, fees,
            refunds, and supported countries remain product decisions.
          </small>
        </aside>
      </div>
    </main>
  );
}
