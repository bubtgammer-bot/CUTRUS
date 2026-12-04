import { Catalog } from "@/components/store/Catalog";
import { flat, type Search } from "@/lib/format";
export const metadata = { title: "Shop" };
export default async function Shop({ searchParams }: { searchParams: Search }) { return <Catalog base="/shop" params={await flat(searchParams)} />; }
