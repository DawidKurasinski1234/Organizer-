/* Zapis danych tylko na tym urządzeniu. Zastępuje bazę z wersji w Claude i ma ten sam kształt. */
'use strict';
(() => {
  const KEY = 'organizer-dane';
  let data = {}, broken = false;
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { broken = true; }
  const subs = new Set();
  const snap = () => ({ docs: Object.keys(data).sort().map(id => ({ id, exists: true, data: () => data[id] })), metadata: { fromCache: false, hasPendingWrites: false } });
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };
  const save = next => {
    if (broken) throw { code: 'unavailable', message: 'nieczytelne dane' };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { throw { code: 'quota_exceeded', message: 'brak miejsca' }; }
    data = next; subs.forEach(f => f(snap()));
  };
  const copy = x => JSON.parse(JSON.stringify(x));
  const col = {
    doc: id => ({
      set: async d => save({ ...data, [id]: copy(d) }),
      update: async d => { if (!data[id]) throw { code: 'invalid_argument', message: 'brak wpisu' }; save({ ...data, [id]: merge(data[id], copy(d)) }); },
      delete: async () => { const { [id]: _, ...rest } = data; save(rest); }
    }),
    onSnapshot: (ok, err) => { if (broken) { setTimeout(() => err({ code: 'unavailable' })); return () => {}; } subs.add(ok); setTimeout(() => ok(snap())); return () => subs.delete(ok); }
  };
  /* druga karta z tą samą aplikacją */
  addEventListener('storage', e => { if (e.key === KEY) { try { data = JSON.parse(e.newValue || '{}'); subs.forEach(f => f(snap())); } catch {} } });
  window.claude = { use: async n => n === 'db' ? { collection: () => col } : n === 'user' ? { id: async () => 'lokalnie' } : null };
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  try { navigator.storage?.persist?.(); } catch {}
})();
