export const store = {
  saved: "atelier:saved",
  draft: "atelier:draft",
  published: "atelier:published",
  recent: "atelier:recent",
};
export const get = <T>(key: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};
export const put = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));
