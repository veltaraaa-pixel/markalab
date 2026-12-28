import type { BookingStatus } from '@/maison/lib/types';
import { STATUS_LABEL } from '@/maison/lib/types';

const CLS: Record<BookingStatus, string> = { confirmed: 'conf', pending: 'pend', completed: 'done', no_show: 'no', cancelled: 'canc' };
export const statusClass = (s: BookingStatus) => CLS[s];
export const Status = ({ s }: { s: BookingStatus }) => <span className={`st ${CLS[s]}`}>{STATUS_LABEL[s]}</span>;

export function Kpi({ label, value, trend, note }: { label: string; value: string | number; trend?: number | null; note?: string }) {
  return (
    <div className="card kpi"><div className="l">{label}</div><div className="v">{value}</div>
      {trend !== undefined && trend !== null ? <span className={`trend ${trend >= 0 ? 'up' : 'down'}`}>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs. periodo anterior</span> : <span className="trend muted">{note}</span>}
    </div>
  );
}

export function Bars({ labels, values, fmt, height = 230 }: { labels: string[]; values: number[]; fmt: (n: number) => string; height?: number }) {
  const raw = Math.max(...values, 1), mag = Math.pow(10, Math.floor(Math.log10(raw))), max = Math.ceil((raw / mag) * 1.05) * mag, every = Math.ceil(labels.length / 16);
  return (
    <div className="bc" role="img" aria-label={`Gráfica: ${labels.map((l, i) => `${l} ${fmt(values[i])}`).join(', ')}`}>
      <div className="bc-y" style={{ height }}>{[4, 3, 2, 1, 0].map((i) => <span key={i}>{fmt((max * i) / 4)}</span>)}</div>
      <div><div className="bc-p" style={{ height }}>{values.map((v, i) => <i key={i} className={i === values.length - 1 ? 'last' : ''} style={{ height: `${(v / max) * 100}%` }} title={`${labels[i]}: ${fmt(v)}`} />)}</div>
        <div className="bc-x">{labels.map((l, i) => <span key={i}>{i % every === 0 ? l : ''}</span>)}</div></div>
    </div>
  );
}

export function HBars({ rows, fmt = (v) => String(v) }: { rows: [string, number][]; fmt?: (v: number) => string }) {
  const max = Math.max(...rows.map((r) => r[1]), 1);
  return <>{rows.map(([l, v]) => <div key={l} className="hb"><span>{l}</span><span className="t"><i style={{ width: `${(v / max) * 100}%` }} /></span><b>{fmt(v)}</b></div>)}</>;
}
