-- Mon duo plus visuel : « Ce qu'il aime » et téléphone du vétérinaire (bouton d'appel).
alter table public.dogs
  add column if not exists likes text,
  add column if not exists vet_phone text;
