export function formatRwf(amount) {
  const num = Number(amount) || 0;
  return `RWF ${num.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString('en-RW', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
