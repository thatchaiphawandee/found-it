import type { Metadata } from "next";
import { ReportForm } from "@/components/forms/ReportForm";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "แจ้งของ" };

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const { type, custody } = await searchParams;
  const atOffice = custody === "office"; // the QR poster on the discipline-office desk links here
  const back = type ? `/report?type=${type}${atOffice ? "&custody=office" : ""}` : "/report";
  await requireUser(back); // signed-out visitors go to /login first, then come back here
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">แจ้งของหายหรือพบของ</h1>
        <p className="mt-1 text-slate-600">ยิ่งให้รายละเอียดชัด ระบบยิ่งจับคู่ได้แม่น</p>
      </div>
      <ReportForm defaultType={type === "found" ? "found" : "lost"} today={today} atOffice={atOffice} />
    </div>
  );
}
