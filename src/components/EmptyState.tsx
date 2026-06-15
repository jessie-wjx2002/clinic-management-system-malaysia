export function EmptyState({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="panel flex min-h-40 items-center justify-center p-6 text-center">
      <div>
        <p className="font-semibold text-slate-700">{title}</p>
        {detail ? <p className="mt-1 text-sm text-slate-500">{detail}</p> : null}
      </div>
    </div>
  );
}
