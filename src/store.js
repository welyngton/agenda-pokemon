// Persistência local (sem backend): tudo fica no localStorage deste navegador.
const KEY = 'agenda-pokemon:v1';

const empty = () => ({ captures: [], prefs: { palette: 'color', sound: true } });

export function loadStore() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const data = JSON.parse(raw);
    return {
      captures: Array.isArray(data.captures) ? data.captures : [],
      prefs: { ...empty().prefs, ...(data.prefs || {}) },
    };
  } catch {
    return empty();
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* modo privado ou armazenamento cheio: segue só em memória */
  }
}

export function newId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
