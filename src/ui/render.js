/**
 * Renderização segura dos blocos da interface:
 * banner de alerta, KPIs, cards dos sensores (com editor de faixa e PNG) e tabela de ocorrências.
 */

import { destroyAllCharts, exportChartAsPng, renderSensorChart } from './charts.js';

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatValue(value, unit = '') {
  if (value === null || value === undefined) return '—';
  const formatted = Number(value).toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
  return unit ? `${formatted} ${unit}` : formatted;
}

function formatRange(range, unit = '') {
  const minStr = range.min !== null && range.min !== undefined ? formatValue(range.min, unit) : 'sem mín.';
  const maxStr = range.max !== null && range.max !== undefined ? formatValue(range.max, unit) : 'sem máx.';
  return `${minStr} a ${maxStr}`;
}

export function renderAlertBanner(summary) {
  const banner = document.getElementById('alert-banner');

  if (summary.totalReadings === 0) {
    banner.className = 'alert-banner is-ok';
    banner.innerHTML = `
      <div>
        <p class="alert-banner-title">Nenhuma leitura no período selecionado</p>
        <p class="alert-banner-desc">
          Ajuste o intervalo de datas ou clique em "Tudo" para visualizar todas as medições.
        </p>
      </div>
    `;
    return;
  }

  if (summary.totalAlerts > 0) {
    banner.className = 'alert-banner is-alert';
    const sensorWord = summary.sensorsInAlert === 1 ? 'sensor' : 'sensores';
    const alertWord = summary.totalAlerts === 1 ? 'leitura fora da faixa' : 'leituras fora da faixa';
    banner.innerHTML = `
      <div>
        <p class="alert-banner-title">
          Atenção: ${summary.totalAlerts} ${alertWord} em ${summary.sensorsInAlert} ${sensorWord}
        </p>
        <p class="alert-banner-desc">
          Verifique os pontos destacados nos gráficos e o detalhamento na tabela de ocorrências abaixo.
        </p>
      </div>
    `;
  } else {
    banner.className = 'alert-banner is-ok';
    banner.innerHTML = `
      <div>
        <p class="alert-banner-title">Todos os sensores estão dentro da faixa definida</p>
        <p class="alert-banner-desc">
          Nenhuma medição ultrapassou os limites configurados no período selecionado.
        </p>
      </div>
    `;
  }
}

export function renderKpis(summary) {
  const grid = document.getElementById('kpi-grid');
  const alertClass = summary.totalAlerts > 0 ? 'is-alert' : 'is-ok';

  grid.innerHTML = `
    <article class="kpi-card">
      <p class="kpi-label">Sensores monitorados</p>
      <p class="kpi-value">${summary.totalSensors}</p>
    </article>
    <article class="kpi-card">
      <p class="kpi-label">Leituras no período</p>
      <p class="kpi-value">${summary.totalReadings.toLocaleString('pt-BR')}</p>
    </article>
    <article class="kpi-card">
      <p class="kpi-label">Sensores com alerta</p>
      <p class="kpi-value ${alertClass}">${summary.sensorsInAlert}</p>
    </article>
    <article class="kpi-card">
      <p class="kpi-label">Ocorrências fora da faixa</p>
      <p class="kpi-value ${alertClass}">${summary.totalAlerts}</p>
    </article>
  `;
}

export function renderSensorsGrid(sensors, callbacks = {}) {
  const grid = document.getElementById('sensors-grid');
  destroyAllCharts();
  grid.innerHTML = '';
  grid.classList.toggle('is-single', sensors.length === 1);

  if (sensors.length === 0) {
    const emptyCard = document.createElement('div');
    emptyCard.className = 'card empty-filter-card';
    emptyCard.innerHTML = `
      <p>Nenhum sensor corresponde aos filtros aplicados.</p>
      <button type="button" class="btn btn-secondary btn-sm" id="btn-clear-inline-filters">
        Limpar filtros
      </button>
    `;
    grid.appendChild(emptyCard);

    emptyCard.querySelector('#btn-clear-inline-filters').addEventListener('click', () => {
      callbacks.onClearFilters?.();
    });
    return;
  }

  for (const sensor of sensors) {
    const card = document.createElement('article');
    card.className = `card sensor-card${sensor.hasAlerts ? ' has-alert' : ''}`;

    const badgeHtml = sensor.hasAlerts
      ? `<span class="badge badge-danger">${sensor.stats.outOfRangeCount} ${sensor.stats.outOfRangeCount === 1 ? 'alerta' : 'alertas'}</span>`
      : `<span class="badge badge-ok">Normal</span>`;

    const percentStr = `${sensor.stats.outOfRangePercent.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
    const isCustomized =
      sensor.range.min !== sensor.defaultRange.min ||
      sensor.range.max !== sensor.defaultRange.max;

    const minValAttr = sensor.range.min !== null && sensor.range.min !== undefined ? sensor.range.min : '';
    const maxValAttr = sensor.range.max !== null && sensor.range.max !== undefined ? sensor.range.max : '';

    card.innerHTML = `
      <div class="sensor-card-header">
        <div>
          <h3 class="sensor-title">${escapeHtml(sensor.name)}</h3>
          <p class="sensor-meta">
            ${sensor.stats.count} ${sensor.stats.count === 1 ? 'leitura' : 'leituras'} •
            Faixa: ${escapeHtml(formatRange(sensor.range, sensor.unit))}
          </p>
        </div>
        <div class="sensor-header-actions">
          ${badgeHtml}
          <button
            type="button"
            class="btn btn-ghost btn-png"
            title="Baixar gráfico como imagem PNG"
            ${sensor.readings.length === 0 ? 'disabled' : ''}
          >
            PNG
          </button>
        </div>
      </div>

      <div class="range-editor" aria-label="Configurar faixa de alerta para ${escapeHtml(sensor.name)}">
        <span class="range-editor-label">Faixa (${escapeHtml(sensor.unit || 'un.')}):</span>
        <label class="range-field">
          <span>Mín.</span>
          <input type="number" step="any" class="range-input input-min" value="${minValAttr}" />
        </label>
        <label class="range-field">
          <span>Máx.</span>
          <input type="number" step="any" class="range-input input-max" value="${maxValAttr}" />
        </label>
        ${
          isCustomized
            ? '<button type="button" class="btn btn-ghost btn-reset-range">Restaurar</button>'
            : ''
        }
      </div>

      <div class="sensor-stats">
        <div class="stat-item">
          <span class="stat-label">Última</span>
          <span class="stat-value ${sensor.stats.latestStatus !== 'normal' ? 'is-alert' : ''}">
            ${escapeHtml(formatValue(sensor.stats.latestValue, sensor.unit))}
          </span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Mínimo</span>
          <span class="stat-value">${escapeHtml(formatValue(sensor.stats.min, sensor.unit))}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Média</span>
          <span class="stat-value">${escapeHtml(formatValue(sensor.stats.avg, sensor.unit))}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Máximo</span>
          <span class="stat-value">${escapeHtml(formatValue(sensor.stats.max, sensor.unit))}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Fora da faixa</span>
          <span class="stat-value ${sensor.hasAlerts ? 'is-alert' : ''}">${escapeHtml(percentStr)}</span>
        </div>
      </div>

      <div class="chart-wrapper">
        ${
          sensor.readings.length > 0
            ? `<canvas aria-label="Gráfico de série temporal de ${escapeHtml(sensor.name)}"></canvas>`
            : '<div class="empty-alerts">Sem leituras neste período.</div>'
        }
      </div>
    `;

    grid.appendChild(card);

    if (sensor.readings.length > 0) {
      const canvas = card.querySelector('canvas');
      renderSensorChart(canvas, sensor);
    }

    // Eventos do card (edição de faixa, restauração e download de PNG)
    const minInput = card.querySelector('.input-min');
    const maxInput = card.querySelector('.input-max');
    const handleRangeChange = () => {
      const parsedMin = minInput.value === '' ? null : Number(minInput.value);
      const parsedMax = maxInput.value === '' ? null : Number(maxInput.value);
      callbacks.onRangeChange?.(sensor.id, {
        min: Number.isFinite(parsedMin) ? parsedMin : null,
        max: Number.isFinite(parsedMax) ? parsedMax : null,
      });
    };

    minInput.addEventListener('change', handleRangeChange);
    maxInput.addEventListener('change', handleRangeChange);

    const resetBtn = card.querySelector('.btn-reset-range');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        callbacks.onRangeReset?.(sensor.id);
      });
    }

    const pngBtn = card.querySelector('.btn-png');
    if (pngBtn && sensor.readings.length > 0) {
      pngBtn.addEventListener('click', () => {
        exportChartAsPng(sensor.id, sensor.name);
      });
    }
  }
}

export function renderAlertSensorOptions(allAlerts, selectedSensorId) {
  const select = document.getElementById('alert-filter-sensor');
  if (!select) return;

  const uniqueSensors = new Map();
  for (const alert of allAlerts) {
    if (!uniqueSensors.has(alert.sensorId)) {
      uniqueSensors.set(alert.sensorId, alert.sensorName);
    }
  }

  const optionsHtml = [
    '<option value="all">Todos os sensores</option>',
    ...Array.from(uniqueSensors.entries()).map(
      ([id, name]) => `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`
    ),
  ].join('');

  select.innerHTML = optionsHtml;
  select.value = uniqueSensors.has(selectedSensorId) ? selectedSensorId : 'all';
}

function renderAlertRow(alert) {
  const badgeClass = alert.type === 'above' ? 'badge-danger' : 'badge-warn';
  const typeLabel = alert.type === 'above' ? 'Acima do máximo' : 'Abaixo do mínimo';

  return `
    <tr>
      <td class="num-cell">${escapeHtml(dateTimeFormatter.format(alert.date))}</td>
      <td>${escapeHtml(alert.sensorName)}</td>
      <td class="num-cell">${escapeHtml(formatValue(alert.value, alert.unit))}</td>
      <td class="num-cell">${escapeHtml(formatRange({ min: alert.min, max: alert.max }, alert.unit))}</td>
      <td><span class="badge ${badgeClass}">${typeLabel}</span></td>
    </tr>
  `;
}

export function renderAlertsTable(alertGroups, totalFiltered, totalAll) {
  const container = document.getElementById('alerts-container');
  const countLabel = document.getElementById('alerts-count-label');

  if (countLabel) {
    if (totalAll === 0) {
      countLabel.textContent = '0 ocorrências';
    } else if (totalFiltered === totalAll) {
      countLabel.textContent = `${totalAll} ${totalAll === 1 ? 'ocorrência' : 'ocorrências'}`;
    } else {
      countLabel.textContent = `Exibindo ${totalFiltered} de ${totalAll} ocorrências`;
    }
  }

  if (totalFiltered === 0) {
    container.innerHTML = `
      <div class="empty-alerts">
        ${
          totalAll === 0
            ? 'Nenhuma ocorrência fora da faixa registrada no período selecionado.'
            : 'Nenhuma ocorrência corresponde aos filtros aplicados na tabela.'
        }
      </div>
    `;
    return;
  }

  const bodyHtml = alertGroups
    .map((group) => {
      const groupHeaderHtml = group.label
        ? `
          <tr class="alerts-group-row">
            <td colspan="5">
              ${escapeHtml(group.label)}
              <span class="alerts-group-count">(${group.items.length} ${group.items.length === 1 ? 'ocorrência' : 'ocorrências'})</span>
            </td>
          </tr>
        `
        : '';

      return groupHeaderHtml + group.items.map(renderAlertRow).join('');
    })
    .join('');

  container.innerHTML = `
    <div class="table-scroll">
      <table class="alerts-table">
        <thead>
          <tr>
            <th>Data e hora</th>
            <th>Sensor</th>
            <th>Valor lido</th>
            <th>Faixa definida</th>
            <th>Ocorrência</th>
          </tr>
        </thead>
        <tbody>
          ${bodyHtml}
        </tbody>
      </table>
    </div>
  `;
}

export function renderDashboard(evaluated, visibleSensors, callbacks) {
  renderAlertBanner(evaluated.summary);
  renderKpis(evaluated.summary);
  renderSensorsGrid(visibleSensors, callbacks);
}
