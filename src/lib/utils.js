export const EXPENSE_CATEGORIES = ['Food','Mess','Groceries','Transportation','Shopping','Education','Hostel/Rent','Utilities','Recharge','Entertainment','Medical','Personal Care','Travel','Subscriptions','Others'];
export const INCOME_CATEGORIES = ['Parental Allowance','Scholarship','Internship Stipend','Freelancing','Part-time Earnings','Gift','Refund','Other Income','Opening Balance'];
export const PAYMENT_METHODS = ['UPI','Cash','Card','Net Banking','Wallet','Other'];
export const CAT_COLORS = {
  Food:'#FF8A5B', Mess:'#FFC24B', Groceries:'#21C78A', Transportation:'#4EA8FF', Shopping:'#FF6B9D', Education:'#8165FF', 'Hostel/Rent':'#9B7BFF', Utilities:'#5BD0EB', Recharge:'#38BDF8', Entertainment:'#F472B6', Medical:'#34D399', 'Personal Care':'#FBBF24', Travel:'#60A5FA', Subscriptions:'#A78BFA', Others:'#94A3B8',
  'Parental Allowance':'#21C78A', Scholarship:'#8165FF', 'Internship Stipend':'#4EA8FF', Freelancing:'#5BD0EB', 'Part-time Earnings':'#FFC24B', Gift:'#FF6B9D', Refund:'#94A3B8', 'Other Income':'#21C78A', 'Opening Balance':'#94A3B8',
};
export const num = (v) => Number(v) || 0;
export function fmt(amount, sym = '₹') {
  const n = num(amount);
  const abs = Math.abs(n);
  const s = abs.toLocaleString('en-IN', { maximumFractionDigits: abs % 1 === 0 ? 0 : 2 });
  return `${n < 0 ? '−' : ''}${sym}${s}`;
}
export function dstr(d) {
  const x = new Date(d); const p = (n) => String(n).padStart(2,'0');
  return `${x.getFullYear()}-${p(x.getMonth()+1)}-${p(x.getDate())}`;
}
export const todayStr = () => dstr(new Date());
export const monthKeyOf = (s) => (s || '').slice(0,7);
export function currentMonthKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }
export function monthLabel(key) {
  if (!key) return '';
  const [y,m] = key.split('-');
  return new Date(Number(y), Number(m)-1, 1).toLocaleDateString('en-IN', { month:'long', year:'numeric' });
}
export function niceDate(s) {
  if (!s) return '';
  const [y,m,d] = s.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}
export function niceDateShort(s) {
  if (!s) return '';
  const [y,m,d] = s.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('en-IN', { day:'numeric', month:'short' });
}
export function addDaysStr(s, days) {
  const [y,m,d] = s.split('-').map(Number); const dt = new Date(y,m-1,d); dt.setDate(dt.getDate()+days); return dstr(dt);
}
export function daysBetween(a, b) {
  const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
  return Math.round((new Date(pb[0],pb[1]-1,pb[2]) - new Date(pa[0],pa[1]-1,pa[2])) / 86400000);
}
export function sumBy(list, fn) { return list.reduce((a, x) => a + fn(x), 0); }
export function groupByCategory(txns) {
  const map = {};
  txns.forEach(t => { map[t.category] = (map[t.category] || 0) + num(t.amount); });
  return Object.entries(map).map(([category, amount]) => ({ category, amount })).sort((a,b) => b.amount - a.amount);
}
export function downloadCSV(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g,'""')}"`;
  const csv = rows.map(r => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type:'text/csv' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}
