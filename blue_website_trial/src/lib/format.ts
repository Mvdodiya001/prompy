export const fmt = (n: number) =>
  n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k" : String(n);
export const money = (n: number) => (n === 0 ? "Free" : "$" + n);
