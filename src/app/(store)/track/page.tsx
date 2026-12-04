import { ActionForm, Field } from "@/components/forms";
import { trackOrder } from "@/actions/shop";
export const metadata = { title: "Track order" };
export default function Track() {
  return <div className="wrap max-w-md pt-2 lg:pt-10"><h1 className="text-2xl sm:text-4xl">Track your order</h1><p className="mt-1 text-sm text-muted">Use the order number and the mobile number from checkout.</p>
    <ActionForm action={trackOrder} className="card mt-5 space-y-3 p-5"><Field label="Order number" name="number" required placeholder="CT-261204-1001" /><Field label="Mobile number" name="phone" type="tel" required /><button className="btn w-full">Track order</button></ActionForm></div>;
}
