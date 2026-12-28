export const img = (id: string | null | undefined, w = 1200) =>
  !id ? '' : id.startsWith('http') ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
