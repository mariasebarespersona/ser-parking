'use client';

export default function UploadBox({ onFiles }: { onFiles: (files: FileList) => void }) {
  return (
    <label className="block cursor-pointer rounded-2xl border border-dashed border-zinc-800/80 p-4 text-zinc-300 hover:bg-zinc-900/50">
      <div className="text-sm font-medium">Sube segmentos (CSV o GeoJSON)</div>
      <div className="text-xs text-zinc-500 mt-1">
        Aún no los procesamos; es para dejar clara la UX.
      </div>
      <input
        type="file"
        accept=".csv,application/geo+json,application/json"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && onFiles(e.target.files)}
      />
    </label>
  );
}
