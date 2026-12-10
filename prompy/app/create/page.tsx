import { CreatePage } from "@/components/create-page";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  return <CreatePage editId={typeof edit === "string" ? edit : undefined} />;
}
