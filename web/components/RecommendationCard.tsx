"use client";
type Rec = {
  id: string;
  street: string;
  lat: number;
  lng: number;
  probability: number; // 0..1
  distance_m: number;
  eta_min: number;
  rank?: number;
};

export default function RecommendationCard({ rec, onHover }: { rec: Rec; onHover?: (id:string | null)=>void }) {
  const pct = Math.round(rec.probability * 100);
  return (
    <div
      onMouseEnter={()=>onHover?.(rec.id)}
      onMouseLeave={()=>onHover?.(null)}
      className="rec-card"
    >
      <div className="flex items-center justify-between">
        <div className="street">{rec.street}</div>
        <div className="text-sm font-semibold">{pct}%</div>
      </div>
      <div className="mt-2 h-2 bg-neutral-900 rounded-full overflow-hidden">
        <div className="h-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #5563ff 0%, #22d3ee 100%)' }} />
      </div>
      <div className="meta">{Math.round(rec.distance_m)} m • {Math.round(rec.eta_min)} min a pie</div>
    </div>
  );
}
