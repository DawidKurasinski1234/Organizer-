/* Zapis danych tylko na tym urządzeniu. Zastępuje bazę z wersji w Claude i ma ten sam kształt. */
'use strict';
/* powrót z logowania Google: token trafia do pamięci telefonu, a adres jest od razu czyszczony */
(() => {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('state') || !(h.has('access_token') || h.has('error'))) return;
  let want = null; try { want = localStorage.getItem('organizer-google-state'); localStorage.removeItem('organizer-google-state'); } catch {}
  history.replaceState(null, '', location.pathname + '#kalendarz');
  const sc = (h.get('scope') || '');
  if (!want || want !== h.get('state')) window.GRET = { err: 'Logowanie wróciło w innym oknie niż aplikacja. Otwórz aplikację z ikony i spróbuj ponownie.' };
  else if (h.has('error')) window.GRET = { err: h.get('error') === 'access_denied' ? 'Nie udzielono zgody w Google.' : 'Google zwrócił błąd logowania: ' + h.get('error').slice(0, 60) };
  else if (!sc.includes('calendar.app.created')) window.GRET = { err: 'Zaznacz w Google zgodę na kalendarze i zaloguj się ponownie.' };
  else { localStorage.setItem('organizer-google-token', JSON.stringify({ t: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 3600) * 1000 })); window.GRET = {}; }
})();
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
