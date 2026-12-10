import { notFound } from "next/navigation";
import { getPrompt } from "@/lib/catalog";
import { PracticePage } from "@/components/practice-page";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const prompt = getPrompt(slug);
  if (!prompt || prompt.access !== "free") notFound();
  return <PracticePage prompt={prompt} />;
}
