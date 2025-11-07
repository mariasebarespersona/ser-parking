"use client";
import { formatISO } from "date-fns";
import { useState, useEffect } from "react";

type Props = {
  onChange: (v: { atISO: string; radiusM: number }) => void;
};

export default function ControlsBar({ onChange }: Props) {
  const [at, setAt] = useState<Date>(new Date());
  const [r, setR] = useState(600); // radio 600 m por defecto

  useEffect(()=>{
    // notify parent of initial values
    onChange({ atISO: at.toISOString(), radiusM: r });
  }, []);

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1">
        <label className="text-sm text-neutral-400">Fecha y hora</label>
        <input
          type="datetime-local"
          value={formatISO(at).slice(0,16)}
          onChange={e => {
            const d = new Date(e.target.value);
            setAt(d);
            onChange({ atISO: d.toISOString(), radiusM: r });
          }}
          className="w-full rounded-2xl bg-neutral-900 border border-neutral-800 px-4 py-3 text-sm"
        />
      </div>
      <div className="space-y-1">
        <label className="text-sm text-neutral-400">Radio (m)</label>
        <input
          type="number"
          min={100}
          max={2000}
          step={50}
          value={r}
          onChange={e=>{
            const val = Number(e.target.value);
            setR(val);
            onChange({ atISO: at.toISOString(), radiusM: val });
          }}
          className="w-full rounded-2xl bg-neutral-900 border border-neutral-800 px-4 py-3 text-sm"
        />
      </div>
    </div>
  );
}
