create or replace view public.vw_segment_scores as
select s.id as segment_id,
       s.zone_code,
       s.approx_slots,
       coalesce(sum(
         case when sig.ts > now() - interval '20 minutes'
              then sig.value * exp(-extract(epoch from (now()-sig.ts))/360.0) * sig.weight
              else 0 end
       ),0) as recent_signal_score
from public.ser_segments s
left join public.occupancy_signals sig on sig.segment_id = s.id
group by s.id;

create or replace function public.fn_recommend_segments(lat double precision, lng double precision, max_k int default 3)
returns table(segment_id uuid, score float8, meters int)
language sql stable as $$
  select s.id,
         (coalesce(v.recent_signal_score,0) + (s.approx_slots::float / nullif(s.length_m,0))) as score,
         st_distance(st_setsrid(st_point(lng, lat),4326)::geography, s.geom)::int as meters
  from public.ser_segments s
  left join public.vw_segment_scores v on v.segment_id = s.id
  where st_dwithin(s.geom, st_setsrid(st_point(lng, lat),4326)::geography, 800)
  order by score desc
  limit max_k;
$$;
