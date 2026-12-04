import { notFound } from "next/navigation";
import { Catalog } from "@/components/store/Catalog";
import { api } from "@/lib/session";
import { flat, type Search } from "@/lib/format";
export default async function Collection({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Search }) {
  const { slug } = await params;
  const c = await api<{ name: string; description: string } | null>("collection_get", { p_slug: slug });
  if (!c) notFound();
  return <Catalog base={`/collections/${slug}`} params={await flat(searchParams)} fixed={{ collection: slug }} title={c.name} intro={c.description} />;
}
