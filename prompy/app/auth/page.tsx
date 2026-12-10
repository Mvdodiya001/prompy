import { AuthPanel } from "@/components/auth-panel";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const query = await searchParams;
  return (
    <AuthPanel next={typeof query.next === "string" ? query.next : undefined} />
  );
}
