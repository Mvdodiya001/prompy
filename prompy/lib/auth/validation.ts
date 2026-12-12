export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (value: string) =>
  value.length <= 254 && EMAIL.test(value.trim());

/** Client-side hints only; Better Auth enforces the same limits on the server. */
export function passwordProblem(value: string): string | null {
  if (value.length < PASSWORD_MIN)
    return `Use at least ${PASSWORD_MIN} characters.`;
  if (value.length > PASSWORD_MAX)
    return `Use at most ${PASSWORD_MAX} characters.`;
  if (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value))
    return "Include at least one letter and one number.";
  return null;
}
