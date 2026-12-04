import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/store/Markdown";
import { api } from "@/lib/session";

type P = { params: Promise<{ slug: string }> };
async function load(params: P["params"]) {
  return api<{ title: string; body: string; seo_description: string } | null>("page_get", { p_slug: (await params).slug });
}
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await load(params); return p ? { title: p.title, description: p.seo_description || undefined } : {}; }
export default async function StaticPage({ params }: P) {
  const p = await load(params);
  if (!p) notFound();
  return <article className="wrap max-w-3xl pt-2 lg:pt-10"><h1 className="text-3xl sm:text-5xl">{p.title}</h1><div className="prose-c mt-4"><Markdown text={p.body} /></div><Link href="/contact" className="btn-light mt-8">Contact us</Link></article>;
}
