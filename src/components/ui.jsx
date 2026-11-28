import { UtensilsCrossed, Coffee, ShoppingBasket, Bus, ShoppingBag, GraduationCap, Building2, Zap, Smartphone, Clapperboard, HeartPulse, Sparkles, Plane, Repeat, LayoutGrid, Wallet, Award, Briefcase, Laptop, Clock, Gift, RotateCcw, TrendingUp, PiggyBank, X, Loader2, Paperclip } from 'lucide-react';
import { CAT_COLORS, fmt, num, niceDateShort } from '../lib/utils';

export const CAT_ICONS = {
  Food: UtensilsCrossed, Mess: Coffee, Groceries: ShoppingBasket, Transportation: Bus, Shopping: ShoppingBag, Education: GraduationCap, 'Hostel/Rent': Building2, Utilities: Zap, Recharge: Smartphone, Entertainment: Clapperboard, Medical: HeartPulse, 'Personal Care': Sparkles, Travel: Plane, Subscriptions: Repeat, Others: LayoutGrid,
  'Parental Allowance': Wallet, Scholarship: Award, 'Internship Stipend': Briefcase, Freelancing: Laptop, 'Part-time Earnings': Clock, Gift, Refund: RotateCcw, 'Other Income': TrendingUp, 'Opening Balance': PiggyBank,
};
export function CategoryIcon({ category, size = 18 }) {
  const Icon = CAT_ICONS[category] || LayoutGrid;
  const color = CAT_COLORS[category] || '#8165FF';
  return <span className="cat-ico" style={{ background: color + '22', color }}><Icon size={size} /></span>;
}
export function Spinner({ label = 'Loading your finances…' }) {
  return <div className="flex flex-col items-center justify-center py-20 gap-3 text-[var(--muted)]"><Loader2 className="animate-spin" size={28} /><p className="text-sm">{label}</p></div>;
}
export function Empty({ title, sub, action }) {
  return <div className="text-center py-14 px-4"><div className="mx-auto w-14 h-14 rounded-2xl bg-[#8165FF]/15 text-[#8165FF] flex items-center justify-center mb-3"><PiggyBank size={26} /></div><p className="font-semibold">{title}</p>{sub && <p className="text-sm text-[var(--muted)] mt-1">{sub}</p>}{action}</div>;
}
export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--card)] shadow-2xl modal-in`}>
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--card)] z-10">
          <h3 className="font-bold text-[15px]">{title}</h3>
          <button onClick={onClose} className="icon-btn"><X size={18} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
export function Progress({ pct, color = '#8165FF', h = 8 }) {
  const p = Math.min(Math.max(pct, 0), 100);
  const c = pct >= 100 ? '#FF5B6A' : pct >= 90 ? '#FF8A5B' : pct >= 75 ? '#FFC24B' : color;
  return <div className="w-full rounded-full bg-[var(--border)] overflow-hidden" style={{ height: h }}><div className="h-full rounded-full transition-all duration-700" style={{ width: p + '%', background: `linear-gradient(90deg, ${c}, ${c}CC)` }} /></div>;
}
export function Donut({ data, size = 190, sym = '₹' }) {
  const total = data.reduce((a, d) => a + num(d.amount), 0);
  if (!total) return <Empty title="No spending yet" sub="Add an expense and your breakdown will appear here." />;
  const R = 70, C = 2 * Math.PI * R; let offset = 0;
  return (
    <div className="flex flex-col lg:flex-row items-center gap-5">
      <svg width={size} height={size} viewBox="0 0 180 180" className="shrink-0 -rotate-90">
        <circle cx="90" cy="90" r={R} fill="none" stroke="var(--border)" strokeWidth="22" />
        {data.map(d => { const frac = num(d.amount) / total; const el = <circle key={d.category} cx="90" cy="90" r={R} fill="none" stroke={CAT_COLORS[d.category] || '#8165FF'} strokeWidth="22" strokeDasharray={`${frac * C} ${C}`} strokeDashoffset={-offset * C} />; offset += frac; return el; })}
      </svg>
      <div className="flex-1 w-full space-y-2 max-h-56 overflow-y-auto pr-1">
        {data.map(d => (
          <div key={d.category} className="flex items-center gap-2 text-sm">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: CAT_COLORS[d.category] || '#8165FF' }} />
            <span className="flex-1 truncate">{d.category}</span>
            <span className="text-[var(--muted)] text-xs">{Math.round(num(d.amount)/total*100)}%</span>
            <span className="font-semibold w-20 text-right">{fmt(d.amount, sym)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Bars({ data, height = 170, sym = '₹' }) {
  // data: [{label, income, expense}]
  const max = Math.max(...data.flatMap(d => [num(d.income), num(d.expense)]), 1);
  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-3" style={{ height }}>
        {data.map(d => (
          <div key={d.label} className="flex-1 flex items-end justify-center gap-1 h-full group relative">
            <div className="w-[38%] max-w-5 rounded-t-md bg-[#21C78A] transition-all" style={{ height: `${num(d.income)/max*100}%`, minHeight: num(d.income) ? 3 : 0 }} title={`Income ${fmt(d.income, sym)}`} />
            <div className="w-[38%] max-w-5 rounded-t-md bg-[#8165FF] transition-all" style={{ height: `${num(d.expense)/max*100}%`, minHeight: num(d.expense) ? 3 : 0 }} title={`Spent ${fmt(d.expense, sym)}`} />
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full hidden group-hover:block z-10 whitespace-nowrap rounded-lg bg-black/85 text-white text-[11px] px-2 py-1">{d.label}: In {fmt(d.income, sym)} · Out {fmt(d.expense, sym)}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-2 sm:gap-3 mt-2">{data.map(d => <div key={d.label} className="flex-1 text-center text-[11px] text-[var(--muted)] truncate">{d.label}</div>)}</div>
      <div className="flex gap-4 mt-3 text-xs text-[var(--muted)]"><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#21C78A]" />Income</span><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#8165FF]" />Expenses</span></div>
    </div>
  );
}
export function AreaChart({ points, height = 160, color = '#8165FF', sym = '₹' }) {
  // points: [{label, value}]
  const max = Math.max(...points.map(p => num(p.value)), 1);
  const W = 600, H = 180, pad = 8;
  const step = points.length > 1 ? (W - pad * 2) / (points.length - 1) : W;
  const coords = points.map((p, i) => [pad + i * step, H - 14 - (num(p.value) / max) * (H - 34)]);
  const line = coords.map((c, i) => `${i ? 'L' : 'M'}${c[0]},${c[1]}`).join(' ');
  const area = `${line} L${coords[coords.length-1]?.[0] || 0},${H} L${pad},${H} Z`;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.35" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <path d={area} fill="url(#ag)" /><path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
        {coords.map((c, i) => <circle key={i} cx={c[0]} cy={c[1]} r="3.5" fill={color}><title>{points[i].label}: {fmt(points[i].value, sym)}</title></circle>)}
      </svg>
      <div className="flex justify-between text-[11px] text-[var(--muted)] mt-1">{points.filter((_,i)=> points.length <= 8 || i % Math.ceil(points.length/7) === 0).map((p,i)=><span key={i}>{p.label}</span>)}</div>
    </div>
  );
}
export function TxnRow({ t, sym = '₹', onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 py-3 px-2 rounded-xl hover:bg-[var(--hover)] transition text-left">
      <CategoryIcon category={t.category} />
      <span className="flex-1 min-w-0">
        <span className="block font-medium text-sm truncate">{t.title}{t.receipt_url ? <Paperclip size={12} className="inline ml-1.5 text-[var(--muted)]" /> : null}</span>
        <span className="block text-xs text-[var(--muted)]">{t.category} · {niceDateShort(t.txn_date)}{t.txn_time ? ` · ${t.txn_time}` : ''}{t.payment_method ? ` · ${t.payment_method}` : ''}</span>
      </span>
      <span className={`font-bold text-sm ${t.type === 'income' ? 'text-[#21C78A]' : ''}`}>{t.type === 'income' ? '+' : '−'}{fmt(t.amount, sym)}</span>
    </button>
  );
}
