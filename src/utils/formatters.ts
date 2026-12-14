export function fmtIDR(n: number): string {
  const num = parseFloat(String(n)) || 0;
  const neg = num < 0;
  const abs = Math.abs(Math.round(num));
  return (neg ? '-' : '') + 'Rp ' + abs.toLocaleString('id-ID');
}

export function fmtShort(n: number): string {
  const num = parseFloat(String(n)) || 0;
  const neg = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  
  if (abs >= 1e12) return neg + 'Rp ' + (abs / 1e12).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' T';
  if (abs >= 1e9) return neg + 'Rp ' + (abs / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M';
  if (abs >= 1e6) return neg + 'Rp ' + (abs / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
  if (abs >= 1e3) return neg + 'Rp ' + (abs / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb';
  return neg + 'Rp ' + Math.round(abs).toLocaleString('id-ID');
}

export function fmtPct(n: number, d: number = 1): string {
  const num = parseFloat(String(n)) || 0;
  return num.toLocaleString('id-ID', { maximumFractionDigits: d }) + '%';
}

export function fmtN(n: number, d: number = 1): string {
  const num = parseFloat(String(n)) || 0;
  return num.toLocaleString('id-ID', { maximumFractionDigits: d });
}