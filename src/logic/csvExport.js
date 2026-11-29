/**
 * Exportação de dados em CSV compatível com Microsoft Excel em português (Brasil).
 *
 * Detalhes intencionais:
 * - Prefixo UTF-8 BOM (\uFEFF) para preservar acentos ao abrir diretamente no Excel.
 * - Separador ponto e vírgula (;) e vírgula decimal, padrão do Excel em PT-BR.
 */

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatNumberPtBr(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace('.', ',');
}

function statusLabel(status) {
  if (status === 'above') return 'Acima do máximo';
  if (status === 'below') return 'Abaixo do mínimo';
  return 'Normal';
}

function triggerCsvDownload(rows, filename) {
  const csvContent = '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

/**
 * Exporta todas as leituras filtradas dos sensores exibidos.
 */
export function exportReadingsCsv(evaluatedSensors, filename = 'leituras-sensores.csv') {
  const header = [
    'Data e hora',
    'Sensor',
    'Valor',
    'Unidade',
    'Limite mínimo',
    'Limite máximo',
    'Status',
  ];

  const rows = [header];

  for (const sensor of evaluatedSensors) {
    for (const reading of sensor.readings) {
      rows.push([
        dateTimeFormatter.format(reading.date),
        sensor.name,
        formatNumberPtBr(reading.value),
        sensor.unit,
        formatNumberPtBr(sensor.range.min),
        formatNumberPtBr(sensor.range.max),
        statusLabel(reading.status),
      ]);
    }
  }

  triggerCsvDownload(rows, filename);
}

/**
 * Exporta apenas as ocorrências fora da faixa (alertas).
 */
export function exportAlertsCsv(allAlerts, filename = 'alertas-sensores.csv') {
  const header = [
    'Data e hora',
    'Sensor',
    'Valor lido',
    'Unidade',
    'Limite mínimo',
    'Limite máximo',
    'Ocorrência',
  ];

  const rows = [header];

  for (const alert of allAlerts) {
    rows.push([
      dateTimeFormatter.format(alert.date),
      alert.sensorName,
      formatNumberPtBr(alert.value),
      alert.unit,
      formatNumberPtBr(alert.min),
      formatNumberPtBr(alert.max),
      statusLabel(alert.type),
    ]);
  }

  triggerCsvDownload(rows, filename);
}
