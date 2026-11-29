/**
 * Persistência local das faixas de alerta editadas pelo usuário.
 * Usa localStorage com try/catch para não falhar em abas privadas ou restritas.
 */

const STORAGE_KEY = 'desafio_t2_laisa_faixas_v1';

export function loadCustomRanges() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCustomRanges(rangesById) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rangesById));
  } catch {
    // Silencioso caso o navegador bloqueie o armazenamento local
  }
}

export function clearCustomRanges() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silencioso
  }
}
