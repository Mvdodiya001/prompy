import { notFound } from "next/navigation";
import { getPrompt } from "@/lib/catalog";
import { PromptDetail } from "@/components/prompt-detail";

export default async function PromptPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const prompt = getPrompt(slug);
  if (!prompt) notFound();
  return <PromptDetail prompt={prompt} />;
}
