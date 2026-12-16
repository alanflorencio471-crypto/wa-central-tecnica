export default function GlobalLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5]/60">
      <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-xs flex items-center gap-3">
        <div className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin" />
        <span className="text-xs font-semibold text-slate-700">Carregando...</span>
      </div>
    </div>
  );
}
