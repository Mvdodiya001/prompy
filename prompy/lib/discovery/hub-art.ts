/**
 * Hub artwork. A hub's image_key names a file in /public/images; this map keeps
 * the crop positions the design uses for the shared artwork.
 */
const DEFAULT_IMAGE = "/images/categories.webp";

const POSITIONS: Record<string, string> = {
  students: "center 12%",
  accounting: "center 18%",
  writing: "center 80%",
  business: "center 75%",
  everyday: "center 55%",
};

const SAFE_KEY = /^[a-z0-9][a-z0-9_-]*\.(webp|png|jpe?g|svg)$/i;

export function hubImage(imageKey: string | null | undefined): string {
  return imageKey && SAFE_KEY.test(imageKey)
    ? `/images/${imageKey}`
    : DEFAULT_IMAGE;
}

export function hubImagePosition(slug: string): string | undefined {
  return POSITIONS[slug];
}
