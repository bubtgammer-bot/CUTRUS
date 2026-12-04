export const NAV = [
  { href: "/admin", label: "Dashboard", icon: "home", perm: "dashboard.view" },
  { href: "/admin/orders", label: "Orders", icon: "box", perm: "orders.manage" },
  { href: "/admin/payments", label: "Payments", icon: "card", perm: "payments.manage" },
  { href: "/admin/products", label: "Product Studio", icon: "bag", perm: "products.manage" },
  { href: "/admin/manage/categories", label: "Categories", icon: "grid", perm: "products.manage" },
  { href: "/admin/manage/brands", label: "Brands", icon: "tag", perm: "products.manage" },
  { href: "/admin/inventory", label: "Inventory", icon: "layers", perm: "inventory.manage" },
  { href: "/admin/customers", label: "Customer 360", icon: "users", perm: "customers.manage" },
  { href: "/admin/manage/coupons", label: "Marketing", icon: "tag", perm: "marketing.manage", also: ["campaigns", "subscribers"] },
  { href: "/admin/manage/shipping_methods", label: "Shipping", icon: "truck", perm: "shipping.manage", also: ["shipping_zones", "divisions", "districts", "upazilas"] },
  { href: "/admin/manage/banners", label: "Content Studio", icon: "edit", perm: "content.manage", also: ["home_sections", "pages", "nav_links", "collections", "reviews"] },
  { href: "/admin/manage/support", label: "Support Inbox", icon: "mail", perm: "support.manage" },
  { href: "/admin/reports", label: "Analytics & Reports", icon: "chart", perm: "reports.view" },
  { href: "/admin/team", label: "Staff & Roles", icon: "shield", perm: "staff.manage" },
  { href: "/admin/audit", label: "Audit Log", icon: "doc", perm: "audit.view" },
  { href: "/admin/manage/settings", label: "Settings", icon: "settings", perm: "settings.manage" },
  { href: "/admin/manage/payment_methods", label: "Payment Setup", icon: "cash", perm: "payments.manage" },
];
export function isActive(path: string, item: { href: string; also?: string[] }) {
  if (item.href === "/admin") return path === "/admin";
  return path === item.href || path.startsWith(item.href + "/") || !!item.also?.some((a) => path.startsWith(`/admin/manage/${a}`));
}
