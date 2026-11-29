-- Nazwy miejscowości, które opowiadają historię (GUGiK PRNG): Polskie/Ruskie/Niemieckie, Olędry, Tatary, Wołoskie, Szlacheckie,
-- Ligota i Wola (wsie na ulgach), Huty, Budy, Kolonie. Para: najbliższa miejscowość o tym samym rdzeniu nazwy (do 20 km).
-- Uruchomienie: psql ... -At -f scripts/nazwy_opowiesci.sql > docs/data/granice/nazwy_opowiesci.geojson
with m as (
  select "NAZWAGLOWNA" n, "GMINA" g, "WOJEWODZTWO" w, geom,
    case
      when "NAZWAGLOWNA" ~* '\mpolsk' then 'pl'
      when "NAZWAGLOWNA" ~* '\mrusk' then 'ru'
      when "NAZWAGLOWNA" ~* '\mniemieck' then 'de'
      when "NAZWAGLOWNA" ~* '(olędr|holendr|olender|holender)' then 'ol'
      when "NAZWAGLOWNA" ~* 'tatar' then 'ta'
      when "NAZWAGLOWNA" ~* 'wołos' then 'wl'
      when "NAZWAGLOWNA" ~* '\mszlachec' then 'sz'
      when "NAZWAGLOWNA" ~* '^(ligot|lgot)' then 'li'
      when "NAZWAGLOWNA" ~* '^(wola|wólk|wolic)' then 'wo'
      when "NAZWAGLOWNA" ~* '^hut[ay]\M' then 'hu'
      when "NAZWAGLOWNA" ~* '^bud[yk]\M' then 'bu'
    end k,
    trim(regexp_replace("NAZWAGLOWNA", '\s+(polsk|rusk|niemieck|szlachec|włościań|kościel|królew)\w*', '', 'i')) rdzen
  from prng.miejscowsci_urzed
  where "RODZAJOBIEKTU" in ('wieś','miasto','osada','kolonia','przysiółek','osada leśna')
), s as (select * from m where k is not null),
p as (
  select s.*, q.n pn, round((st_distance(s.geom, q.geom) / 1000)::numeric, 1) pd
  from s left join lateral (
    select o.n, o.geom from m o
    where s.k in ('pl','ru','de','sz') and o.n <> s.n and o.rdzen = s.rdzen and st_dwithin(o.geom, s.geom, 20000)
    order by o.geom <-> s.geom limit 1) q on true
)
select json_build_object('type','FeatureCollection','features', json_agg(json_build_object(
  'type','Feature',
  'properties', json_strip_nulls(json_build_object('k',k,'n',n,'g',g,'w',w,'t',pn,'d',pd)),
  'geometry', json_build_object('type','Point','coordinates', json_build_array(
     round(st_x(st_transform(geom,4326))::numeric,4), round(st_y(st_transform(geom,4326))::numeric,4))))))
from p;
