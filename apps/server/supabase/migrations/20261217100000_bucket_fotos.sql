-- Fotos de perfil (RF-SET-02, Fase 6): bucket PRIVADO "avatars".
-- Archivos en "<user_id>/<uuid>.jpg". No se crean políticas sobre storage.objects:
-- nadie con la clave publishable puede leer ni escribir; solo la API (service role) firma
-- URLs de subida y de descarga, y siempre dentro de la carpeta del usuario del token.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
