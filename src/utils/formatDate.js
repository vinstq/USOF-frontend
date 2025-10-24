export function pickCreatedAt(obj) {
  return (
    obj?.createdAt ??
    obj?.created_at ??
    obj?.created ??
    obj?.date ??
    obj?.publishedAt ??
    null
  );
}

export function formatDate(raw) {
  if (raw == null) return '';
  let n = Number(raw);

  let d;
  if (!Number.isNaN(n)) {
    if (String(Math.trunc(n)).length === 10) n = n * 1000;
    d = new Date(n);
  } else {
    d = new Date(raw);
  }

  if (Number.isNaN(d.getTime())) return String(raw);

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy}, ${hh}:${mi}:${ss}`;
}
