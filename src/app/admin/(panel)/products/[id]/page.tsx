import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { Title } from "@/components/admin/ui";
import { api, requireAdmin } from "@/lib/session";
export const metadata = { title: "Product" };
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("products.manage");
  const id = (await params).id; const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await api<any>("admin_product", { p_id: isNew ? null : id });
  if (!isNew && !data.product) notFound();
  return <><Title title={isNew ? "New product" : data.product.name}><Link href="/admin/products" className="btn-light btn-sm">All products</Link>{data.product?.status === "active" && <Link href={`/products/${data.product.slug}`} className="btn-light btn-sm">View in store</Link>}</Title><ProductEditor {...data} /></>;
}
