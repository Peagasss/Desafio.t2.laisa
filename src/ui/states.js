/**
 * Controle centralizado dos estados visuais da tela:
 * carregamento, erro amigável, estado vazio e painel pronto.
 */

const elements = {
  loading: () => document.getElementById('state-loading'),
  error: () => document.getElementById('state-error'),
  errorMessage: () => document.getElementById('error-message'),
  empty: () => document.getElementById('state-empty'),
  emptyMessage: () => document.getElementById('empty-message'),
  dashboard: () => document.getElementById('dashboard-content'),
  infoNotice: () => document.getElementById('info-notice'),
};

function hideAllStates() {
  elements.loading().classList.add('hidden');
  elements.error().classList.add('hidden');
  elements.empty().classList.add('hidden');
  elements.dashboard().classList.add('hidden');
}

export function showLoading() {
  hideAllStates();
  elements.loading().classList.remove('hidden');
}

export function showError(message) {
  hideAllStates();
  elements.errorMessage().textContent = message;
  elements.error().classList.remove('hidden');
}

export function showEmpty(message) {
  hideAllStates();
  if (message) {
    elements.emptyMessage().textContent = message;
  }
  elements.empty().classList.remove('hidden');
}

export function showDashboard() {
  hideAllStates();
  elements.dashboard().classList.remove('hidden');
}

export function showInfoNotice(messages) {
  const el = elements.infoNotice();
  if (!messages || messages.length === 0) {
    el.classList.add('hidden');
    el.textContent = '';
    return;
  }
  el.textContent = messages.join(' • ');
  el.classList.remove('hidden');
}
