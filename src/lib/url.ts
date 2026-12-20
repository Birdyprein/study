/** Prefix an internal path with Astro's configured base ("/study/"). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return `${base}${path.replace(/^\/+/, '')}`;
}

export function noteUrl(slug: string): string {
  return url(`notes/${slug}/`);
}
