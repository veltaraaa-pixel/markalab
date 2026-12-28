-- Datos iniciales de la demo. Cambia nombres, precios y horarios por los reales.
insert into services (slug, name, description, duration_min, price_mxn, image_id, keywords, sort) values
 ('corte-de-autor',      'Corte de autor',       'Consulta, lavado, corte a tijera o máquina y peinado', 45, 450, '1672642150228-3fcd5826ec26', '{corte,cabello,pelo}', 1),
 ('afeitado-ritual',     'Afeitado ritual',      'Vapor, navaja, toalla caliente y bálsamo',             40, 380, '1494873446894-adbfecfc407a', '{afeitado,navaja,rasurado}', 2),
 ('barba-esculpida',     'Barba esculpida',      'Diseño, perfilado y aceites esenciales',               30, 300, '1634484144058-fbe30f770ca1', '{barba}', 3),
 ('experiencia-completa','Experiencia completa', 'Corte, barba, mascarilla y masaje',                    90, 850, '1503951914875-452162b0f3f1', '{completo,combo,todo}', 4),
 ('fade-de-precision',   'Fade de precisión',    'Degradado a mano alzada con acabado a navaja',         45, 500, '1634480257305-7f4ca3582e6a', '{fade,degradado,desvanecido}', 5)
on conflict (slug) do nothing;

insert into staff (name, specialty, image_id, sort)
select * from (values
 ('Barbero 1', 'Maestro barbero · cortes clásicos', '1605497788044-5a32c7078486', 1),
 ('Barbero 2', 'Barba y afeitado con navaja',       '1494873446894-adbfecfc407a', 2),
 ('Barbero 3', 'Fades y texturas',                  '1672642150228-3fcd5826ec26', 3)
) as v(name, specialty, image_id, sort)
where not exists (select 1 from staff);

insert into business_hours (weekday, open_time, close_time) values
 (0, '11:00', '17:00'),
 (1, '10:00', '20:00'), (2, '10:00', '20:00'), (3, '10:00', '20:00'),
 (4, '10:00', '20:00'), (5, '10:00', '20:00'), (6, '09:00', '19:00')
on conflict (weekday) do nothing;

-- Para dar acceso al panel: crea el usuario en Authentication > Users y luego
-- insert into admins (user_id) select id from auth.users where email = 'tu@correo.com';
