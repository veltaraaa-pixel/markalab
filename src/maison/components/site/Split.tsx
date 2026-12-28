/** Título que aparece palabra por palabra. Usa {em:'texto'} para las palabras doradas. */
export type Part = string | { em: string };
export function Split({ parts, as: Tag = 'h2', className = '', style }: { parts: Part[]; as?: 'h1' | 'h2'; className?: string; style?: React.CSSProperties }) {
  let i = 0;
  const words = (text: string, em: boolean) => text.split(/(\s+)/).filter(Boolean).map((w, k) => {
    if (/^\s+$/.test(w)) return w;
    const span = <span className="w" key={`${i}-${k}`}><span style={{ ['--i' as string]: i++ }}>{w}</span></span>;
    return em ? <em key={`e${i}-${k}`}>{span}</em> : span;
  });
  return <Tag className={`split ${className}`} data-reveal="split" style={style}>{parts.flatMap((p) => (typeof p === 'string' ? words(p, false) : words(p.em, true)))}</Tag>;
}
