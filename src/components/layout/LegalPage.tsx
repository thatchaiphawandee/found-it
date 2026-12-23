// Shared layout for the privacy and terms pages: one readable column of text.
export function LegalPage(props: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">{props.title}</h1>
        <p className="mt-1 text-sm text-slate-500">ปรับปรุงล่าสุด {props.updated}</p>
      </header>
      <div className="space-y-8 border-t border-slate-200 pt-8 text-pretty leading-relaxed text-slate-700 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:mt-1 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {props.children}
      </div>
    </article>
  );
}
