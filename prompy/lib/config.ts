export const siteConfig = {
  name: "Prompy",
  description: "Useful prompts for real work, study, and life.",
  currency: "INR",
  demoMode: true,
  semanticSearchReady: false,
  paymentsReady: false,
} as const;

export const formatPrice = (
  minor: number,
  currency: string = siteConfig.currency,
) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(minor / 100);
