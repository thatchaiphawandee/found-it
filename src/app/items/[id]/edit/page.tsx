import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportForm } from "@/components/forms/ReportForm";
import { requireUser } from "@/lib/auth";
import { getItem } from "@/lib/items";

export const metadata: Metadata = { title: "แก้ไขรายงาน" };

export default async function EditItemPage({ params }: PageProps<"/items/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/items/${id}/edit`);
  const item = await getItem(id);
  // Same rule as the RLS policy: only the owner, only while the report is open.
  if (!item || item.user_id !== user.id || item.status !== "active") notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight text-slate-900">แก้ไขรายงาน</h1>
      <ReportForm defaultType={item.type} today={new Date().toISOString().slice(0, 10)} item={item} />
    </div>
  );
}
