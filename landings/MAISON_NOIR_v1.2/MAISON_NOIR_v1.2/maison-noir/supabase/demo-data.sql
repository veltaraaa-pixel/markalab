-- OPCIONAL: datos de demostración para presentar el panel con historial
-- (≈60 días de citas pasadas y algunas futuras). No lo corras en producción real.
-- Para borrarlos: delete from bookings where notes = 'demo'; delete from clients where notes = 'demo';
do $$
declare
  names text[] := array['Luis Hernández','Carlos García','Jorge Martínez','Miguel López','Andrés González','Diego Pérez','Ricardo Rodríguez','Fernando Sánchez','Alejandro Ramírez','Raúl Torres','Emilio Flores','Pablo Rivera','Iván Gómez','Óscar Díaz','Héctor Cruz','Rodrigo Morales','Javier Reyes','Mateo Ortiz','Santiago Jiménez','Sebastián Ruiz','Daniel Vargas','Tomás Castillo','Adrián Mendoza','Gael Herrera','Bruno Aguilar','Leonardo Medina','Joaquín Castro','Marco Romero','Arturo Navarro','Hugo Domínguez'];
  i int; d int; t int; s record; st record; c uuid; r float; day date; o time; cl time; status booking_status;
begin
  for i in 1..array_length(names,1) loop
    insert into clients (name, phone, email, notes, created_at)
    values (names[i], '55' || lpad((10000000 + i*7919)::text, 8, '0'), null, 'demo', now() - ((random()*300)::int || ' days')::interval)
    on conflict (phone) do nothing;
  end loop;
  for d in -60..7 loop
    day := (now() at time zone 'America/Mexico_City')::date + d;
    select open_time, close_time into o, cl from business_hours where weekday = extract(dow from day);
    continue when o is null;
    for st in select id from staff where active loop
      t := extract(hour from o)*60 + extract(minute from o);
      while t < extract(hour from cl)*60 - 30 loop
        select * into s from services where active order by random() limit 1;
        if random() < (case when extract(dow from day) in (4,5,6) then 0.75 else 0.55 end) - greatest(d,0)*0.06
           and t + s.duration_min <= extract(hour from cl)*60 then
          select id into c from clients where notes = 'demo' order by random()^ (case when random() < .3 then 1 else 3 end) limit 1;
          r := random();
          status := case when d < 0 then (case when r < .86 then 'completed' when r < .93 then 'no_show' else 'cancelled' end)::booking_status
                         else (case when r < .8 then 'confirmed' else 'pending' end)::booking_status end;
          begin
            insert into bookings (client_id, service_id, staff_id, starts_at, ends_at, status, source, price_mxn, notes)
            values (c, s.id, st.id,
              (day + make_interval(mins => t)) at time zone 'America/Mexico_City',
              (day + make_interval(mins => t + s.duration_min)) at time zone 'America/Mexico_City',
              status, (array['web','web','chat','whatsapp','walk_in','admin'])[1 + floor(random()*6)::int], s.price_mxn, 'demo');
          exception when exclusion_violation then null; end;
          t := t + s.duration_min + (case when random() < .4 then 15 else 0 end);
        else
          t := t + 30;
        end if;
      end loop;
    end loop;
  end loop;
end $$;
