/**
 * Renderização dos gráficos de série temporal com Chart.js + plugin de anotações.
 * Cada instância é guardada em um Map para ser destruída corretamente antes de redesenhar.
 */

import Chart from 'chart.js/auto';
import annotationPlugin from 'chartjs-plugin-annotation';

// Preenche o fundo do canvas com branco para que o PNG exportado não fique transparente
const whiteCanvasBackgroundPlugin = {
  id: 'whiteCanvasBackground',
  beforeDraw(chart) {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  },
};

Chart.register(annotationPlugin, whiteCanvasBackgroundPlugin);

const chartInstances = new Map();

const shortDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const fullDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function destroyAllCharts() {
  for (const chart of chartInstances.values()) {
    chart.destroy();
  }
  chartInstances.clear();
}

export function getChartBase64Png(sensorId) {
  const chart = chartInstances.get(sensorId);
  if (!chart) return null;
  return chart.toBase64Image('image/png', 1);
}

export function exportChartAsPng(sensorId, sensorName) {
  const dataUrl = getChartBase64Png(sensorId);
  if (!dataUrl) return;

  const safeName = String(sensorName || sensorId)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `grafico-${safeName || 'sensor'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function buildAnnotations(range, unit) {
  const annotations = {};
  const hasMin = range.min !== null && range.min !== undefined;
  const hasMax = range.max !== null && range.max !== undefined;
  const suffix = unit ? ` ${unit}` : '';

  // Área sombreada indicando a faixa segura
  if (hasMin && hasMax) {
    annotations.safeZone = {
      type: 'box',
      yMin: range.min,
      yMax: range.max,
      backgroundColor: 'rgba(20, 99, 76, 0.08)',
      borderWidth: 0,
      drawTime: 'beforeDatasetsDraw',
    };
  }

  if (hasMin) {
    annotations.minLine = {
      type: 'line',
      yMin: range.min,
      yMax: range.min,
      borderColor: 'rgba(217, 119, 6, 0.75)',
      borderWidth: 1.5,
      borderDash: [5, 4],
      label: {
        display: true,
        content: `Mín: ${range.min}${suffix}`,
        position: 'start',
        backgroundColor: 'rgba(255, 251, 235, 0.92)',
        color: '#b45309',
        font: { size: 11, weight: '600' },
        padding: { x: 6, y: 2 },
        borderRadius: 4,
      },
    };
  }

  if (hasMax) {
    annotations.maxLine = {
      type: 'line',
      yMin: range.max,
      yMax: range.max,
      borderColor: 'rgba(220, 38, 38, 0.75)',
      borderWidth: 1.5,
      borderDash: [5, 4],
      label: {
        display: true,
        content: `Máx: ${range.max}${suffix}`,
        position: 'end',
        backgroundColor: 'rgba(254, 242, 242, 0.92)',
        color: '#b91c1c',
        font: { size: 11, weight: '600' },
        padding: { x: 6, y: 2 },
        borderRadius: 4,
      },
    };
  }

  return annotations;
}

export function renderSensorChart(canvas, sensor) {
  if (chartInstances.has(sensor.id)) {
    chartInstances.get(sensor.id).destroy();
    chartInstances.delete(sensor.id);
  }

  const labels = sensor.readings.map((r) => shortDateFormatter.format(r.date));
  const values = sensor.readings.map((r) => r.value);

  const pointBackgroundColors = sensor.readings.map((r) => {
    if (r.status === 'above') return '#dc2626';
    if (r.status === 'below') return '#d97706';
    return '#14634c';
  });

  const pointRadii = sensor.readings.map((r) => (r.status === 'normal' ? 3 : 5.5));
  const pointHoverRadii = sensor.readings.map((r) => (r.status === 'normal' ? 5 : 7.5));

  const suffix = sensor.unit ? ` ${sensor.unit}` : '';

  const chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: sensor.name,
          data: values,
          borderColor: '#14634c',
          borderWidth: 2,
          tension: 0.25,
          fill: false,
          pointBackgroundColor: pointBackgroundColors,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
          pointRadius: pointRadii,
          pointHoverRadius: pointHoverRadii,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        annotation: {
          annotations: buildAnnotations(sensor.range, sensor.unit),
        },
        tooltip: {
          backgroundColor: '#15221d',
          titleFont: { size: 12, weight: '600' },
          bodyFont: { size: 12 },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            title(items) {
              const index = items[0]?.dataIndex ?? 0;
              const reading = sensor.readings[index];
              return reading ? fullDateFormatter.format(reading.date) : '';
            },
            label(context) {
              const reading = sensor.readings[context.dataIndex];
              const valueStr = `${reading.value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}${suffix}`;
              if (reading.status === 'above') {
                return ` ${valueStr} — Acima do máximo (${sensor.range.max}${suffix})`;
              }
              if (reading.status === 'below') {
                return ` ${valueStr} — Abaixo do mínimo (${sensor.range.min}${suffix})`;
              }
              return ` ${valueStr} — Dentro da faixa`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
          },
          ticks: {
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 6,
            color: '#6c7f77',
            font: { size: 11 },
          },
        },
        y: {
          grid: {
            color: '#edf2ef',
          },
          ticks: {
            color: '#6c7f77',
            font: { size: 11 },
            callback(value) {
              return `${value}${suffix}`;
            },
          },
        },
      },
    },
  });

  chartInstances.set(sensor.id, chart);
  return chart;
}
