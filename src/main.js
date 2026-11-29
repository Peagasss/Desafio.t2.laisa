/**
 * Ponto de entrada da aplicação.
 * Mantém o estado central (dataset, filtros e faixas personalizadas) e coordena
 * a reavaliação e renderização sempre que o usuário interage com a interface.
 */

import { parseSensorsJson } from './data/parser.js';
import { loadCustomRanges, saveCustomRanges } from './data/storage.js';
import { evaluateAllSensors } from './logic/alerts.js';
import { exportAlertsCsv, exportReadingsCsv } from './logic/csvExport.js';
import {
  filterSensorsByAlertStatus,
  filterSensorsByPeriod,
  getDatasetTimeBounds,
  toDateTimeLocalValue,
} from './logic/filters.js';
import { renderDashboard } from './ui/render.js';
import { showDashboard, showError, showInfoNotice, showLoading } from './ui/states.js';

const DEFAULT_DATA_URL = './data/sensores.json';

const appState = {
  parsed: null,
  bounds: { minDate: null, maxDate: null },
  customRanges: loadCustomRanges(),
  filterStart: null,
  filterEnd: null,
  onlyAlerts: false,
  lastEvaluated: null,
  lastVisibleSensors: [],
};

function updatePresetButtons(activePreset) {
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === activePreset);
  });
}

function syncFilterInputs() {
  const startInput = document.getElementById('filter-start');
  const endInput = document.getElementById('filter-end');
  const onlyAlertsCheckbox = document.getElementById('filter-only-alerts');

  startInput.value = toDateTimeLocalValue(appState.filterStart);
  endInput.value = toDateTimeLocalValue(appState.filterEnd);
  onlyAlertsCheckbox.checked = appState.onlyAlerts;
}

function updateExportButtons() {
  const readingsBtn = document.getElementById('btn-export-readings-csv');
  const alertsBtn = document.getElementById('btn-export-alerts-csv');

  const hasReadings = (appState.lastEvaluated?.summary.totalReadings ?? 0) > 0;
  const hasAlerts = (appState.lastEvaluated?.allAlerts.length ?? 0) > 0;

  readingsBtn.disabled = !hasReadings;
  alertsBtn.disabled = !hasAlerts;
}

function refreshView() {
  if (!appState.parsed) return;

  const periodFiltered = filterSensorsByPeriod(
    appState.parsed.sensors,
    appState.filterStart,
    appState.filterEnd
  );

  const evaluated = evaluateAllSensors(periodFiltered, appState.customRanges);
  const visibleSensors = filterSensorsByAlertStatus(evaluated.sensors, appState.onlyAlerts);

  appState.lastEvaluated = evaluated;
  appState.lastVisibleSensors = visibleSensors;

  renderDashboard(evaluated, visibleSensors, {
    onRangeChange(sensorId, newRange) {
      const normalized = { ...newRange };
      if (
        normalized.min !== null &&
        normalized.max !== null &&
        normalized.min > normalized.max
      ) {
        [normalized.min, normalized.max] = [normalized.max, normalized.min];
      }
      appState.customRanges[sensorId] = normalized;
      saveCustomRanges(appState.customRanges);
      refreshView();
    },
    onRangeReset(sensorId) {
      delete appState.customRanges[sensorId];
      saveCustomRanges(appState.customRanges);
      refreshView();
    },
    onClearFilters() {
      resetFiltersToAll();
    },
  });

  updateExportButtons();
}

function resetFiltersToAll() {
  appState.filterStart = appState.bounds.minDate;
  appState.filterEnd = appState.bounds.maxDate;
  appState.onlyAlerts = false;
  syncFilterInputs();
  updatePresetButtons('all');
  refreshView();
}

function applyPreset(preset) {
  if (!appState.bounds.maxDate) return;

  if (preset === 'all') {
    appState.filterStart = appState.bounds.minDate;
    appState.filterEnd = appState.bounds.maxDate;
  } else if (preset === '24h') {
    const start = new Date(appState.bounds.maxDate.getTime() - 24 * 60 * 60 * 1000);
    appState.filterStart =
      appState.bounds.minDate && start < appState.bounds.minDate ? appState.bounds.minDate : start;
    appState.filterEnd = appState.bounds.maxDate;
  } else if (preset === '12h') {
    const start = new Date(appState.bounds.maxDate.getTime() - 12 * 60 * 60 * 1000);
    appState.filterStart =
      appState.bounds.minDate && start < appState.bounds.minDate ? appState.bounds.minDate : start;
    appState.filterEnd = appState.bounds.maxDate;
  }

  syncFilterInputs();
  updatePresetButtons(preset);
  refreshView();
}

function applyDataset(rawData, fileLabel = null) {
  const parsed = parseSensorsJson(rawData);
  appState.parsed = parsed;
  appState.bounds = getDatasetTimeBounds(parsed.sensors);
  appState.filterStart = appState.bounds.minDate;
  appState.filterEnd = appState.bounds.maxDate;
  appState.onlyAlerts = false;

  const titleEl = document.getElementById('dashboard-title');
  if (parsed.metadata.title) {
    titleEl.textContent = parsed.metadata.title;
  } else if (fileLabel) {
    titleEl.textContent = `Monitoramento — ${fileLabel}`;
  } else {
    titleEl.textContent = 'Séries Temporais de Sensores';
  }

  const notices = [];
  if (parsed.metadata.isDemo) {
    notices.push(
      'Exibindo dados demonstrativos temporários — use "Carregar JSON" para importar o arquivo oficial da Comissão Organizadora.'
    );
  }
  if (parsed.warnings.length > 0) {
    notices.push(
      `${parsed.warnings.length} registro(s) inconsistente(s) foram ignorados durante a leitura.`
    );
  }
  showInfoNotice(notices);

  syncFilterInputs();
  updatePresetButtons('all');
  refreshView();
  showDashboard();
}

async function loadDefaultDataset() {
  showLoading();
  showInfoNotice([]);

  try {
    const response = await fetch(DEFAULT_DATA_URL, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(
        `Não foi possível acessar o arquivo padrão (HTTP ${response.status}). Você pode importar um arquivo JSON manualmente pelo botão "Carregar JSON".`
      );
    }

    const rawData = await response.json();
    applyDataset(rawData);
  } catch (error) {
    const message =
      error instanceof SyntaxError
        ? 'O arquivo JSON padrão está malformado e não pôde ser interpretado.'
        : error.message || 'Falha ao carregar os dados dos sensores.';
    showError(message);
  }
}

function handleUploadedFile(file) {
  if (!file) return;

  showLoading();
  showInfoNotice([]);

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsedJson = JSON.parse(String(reader.result));
      applyDataset(parsedJson, file.name);
    } catch (error) {
      const message =
        error instanceof SyntaxError
          ? `O arquivo "${file.name}" não é um JSON válido. Verifique a sintaxe do arquivo.`
          : error.message || `Não foi possível interpretar o arquivo "${file.name}".`;
      showError(message);
    }
  };

  reader.onerror = () => {
    showError(`Não foi possível ler o arquivo "${file.name}".`);
  };

  reader.readAsText(file, 'UTF-8');
}

function setupEvents() {
  const fileInput = document.getElementById('json-file-input');
  const retryButton = document.getElementById('btn-retry-default');
  const dropOverlay = document.getElementById('drop-overlay');
  const startInput = document.getElementById('filter-start');
  const endInput = document.getElementById('filter-end');
  const onlyAlertsCheckbox = document.getElementById('filter-only-alerts');
  const exportReadingsBtn = document.getElementById('btn-export-readings-csv');
  const exportAlertsBtn = document.getElementById('btn-export-alerts-csv');

  const uploadLabel = document.querySelector('label[for="json-file-input"]');
  if (uploadLabel) {
    uploadLabel.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        fileInput.click();
      }
    });
  }

  fileInput.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    handleUploadedFile(file);
    event.target.value = '';
  });

  retryButton.addEventListener('click', () => {
    loadDefaultDataset();
  });

  startInput.addEventListener('change', () => {
    appState.filterStart = startInput.value ? new Date(startInput.value) : null;
    updatePresetButtons(null);
    refreshView();
  });

  endInput.addEventListener('change', () => {
    appState.filterEnd = endInput.value ? new Date(endInput.value) : null;
    updatePresetButtons(null);
    refreshView();
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPreset(btn.dataset.preset);
    });
  });

  onlyAlertsCheckbox.addEventListener('change', () => {
    appState.onlyAlerts = onlyAlertsCheckbox.checked;
    refreshView();
  });

  exportReadingsBtn.addEventListener('click', () => {
    if (!appState.lastEvaluated) return;
    exportReadingsCsv(appState.lastVisibleSensors);
  });

  exportAlertsBtn.addEventListener('click', () => {
    if (!appState.lastEvaluated) return;
    exportAlertsCsv(appState.lastEvaluated.allAlerts);
  });

  // Suporte a arrastar e soltar arquivo JSON na página
  let dragCounter = 0;

  window.addEventListener('dragenter', (event) => {
    event.preventDefault();
    dragCounter += 1;
    dropOverlay.classList.remove('hidden');
  });

  window.addEventListener('dragover', (event) => {
    event.preventDefault();
  });

  window.addEventListener('dragleave', () => {
    dragCounter -= 1;
    if (dragCounter <= 0) {
      dragCounter = 0;
      dropOverlay.classList.add('hidden');
    }
  });

  window.addEventListener('drop', (event) => {
    event.preventDefault();
    dragCounter = 0;
    dropOverlay.classList.add('hidden');

    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleUploadedFile(file);
    }
  });
}

setupEvents();
loadDefaultDataset();
