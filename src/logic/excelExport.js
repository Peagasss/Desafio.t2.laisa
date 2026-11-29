/**
 * Exportação formatada em Excel (.xlsx) com múltiplas abas, estilização
 * de tabelas, destaque condicional de alertas e gráficos embutidos.
 *
 * Usa importação dinâmica de `exceljs` para não pesar no carregamento inicial da página.
 */

import { getChartBase64Png } from '../ui/charts.js';

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const COLORS = {
  primary: 'FF14634C',
  primarySoft: 'FFE6F3EE',
  headerText: 'FFFFFFFF',
  zebra: 'FFF8FAF9',
  border: 'FFDCE4E0',
  text: 'FF15221D',
  okBg: 'FFECFDF3',
  okText: 'FF15803D',
  warnBg: 'FFFFFBEB',
  warnText: 'FFB45309',
  dangerBg: 'FFFEF2F2',
  dangerText: 'FFB91C1C',
};

const thinBorder = {
  top: { style: 'thin', color: { argb: COLORS.border } },
  left: { style: 'thin', color: { argb: COLORS.border } },
  bottom: { style: 'thin', color: { argb: COLORS.border } },
  right: { style: 'thin', color: { argb: COLORS.border } },
};

function statusLabel(status) {
  if (status === 'above') return 'Acima do máximo';
  if (status === 'below') return 'Abaixo do mínimo';
  return 'Normal';
}

function formatRangeText(range, unit = '') {
  const suffix = unit ? ` ${unit}` : '';
  const minStr = range.min !== null && range.min !== undefined ? `${range.min}${suffix}` : 'sem mín.';
  const maxStr = range.max !== null && range.max !== undefined ? `${range.max}${suffix}` : 'sem máx.';
  return `${minStr} a ${maxStr}`;
}

function styleHeaderRow(row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLORS.headerText } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.primary } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = thinBorder;
  });
}

function styleStatusCell(cell, status) {
  if (status === 'above') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.dangerBg } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.dangerText } };
  } else if (status === 'below') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.warnBg } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.warnText } };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.okBg } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.okText } };
  }
}

export async function exportFormattedExcel({
  title = 'Relatório de Monitoramento de Sensores',
  summary,
  sensors,
  alerts,
  filename = 'relatorio-sensores.xlsx',
}) {
  const excelModule = await import('exceljs');
  const ExcelJS = excelModule.default || excelModule;
  const WorkbookCtor = ExcelJS?.Workbook || window.ExcelJS?.Workbook;
  if (!WorkbookCtor) {
    throw new Error('Não foi possível inicializar a biblioteca de exportação Excel.');
  }
  const workbook = new WorkbookCtor();
  workbook.creator = 'Monitoramento de Sensores';
  workbook.created = new Date();

  // =========================================================================
  // ABA 1: Resumo e Gráficos
  // =========================================================================
  const summarySheet = workbook.addWorksheet('Resumo e Gráficos', {
    views: [{ showGridLines: true }],
  });

  summarySheet.columns = [
    { width: 24 },
    { width: 10 },
    { width: 11 },
    { width: 13 },
    { width: 12 },
    { width: 12 },
    { width: 12 },
    { width: 22 },
    { width: 13 },
    { width: 15 },
    { width: 14 },
  ];

  // Cabeçalho do relatório
  summarySheet.mergeCells('A1:K1');
  const titleCell = summarySheet.getCell('A1');
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: COLORS.headerText } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.primary } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  summarySheet.getRow(1).height = 30;

  summarySheet.mergeCells('A2:K2');
  const subtitleCell = summarySheet.getCell('A2');
  subtitleCell.value = `Gerado em ${dateTimeFormatter.format(new Date())} • Sensores: ${summary.totalSensors} | Leituras: ${summary.totalReadings} | Sensores em alerta: ${summary.sensorsInAlert} | Ocorrências: ${summary.totalAlerts}`;
  subtitleCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: COLORS.text } };
  subtitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.primarySoft } };
  subtitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  summarySheet.getRow(2).height = 22;

  // Tabela de resumo por sensor
  const summaryHeaderRow = summarySheet.addRow([]);
  summaryHeaderRow.height = 8;

  const tableHeader = summarySheet.addRow([
    'Sensor',
    'Unidade',
    'Leituras',
    'Última leitura',
    'Mínimo',
    'Média',
    'Máximo',
    'Faixa definida',
    'Ocorrências',
    '% Fora da faixa',
    'Status',
  ]);
  styleHeaderRow(tableHeader);

  sensors.forEach((sensor, index) => {
    const row = summarySheet.addRow([
      sensor.name,
      sensor.unit || '—',
      sensor.stats.count,
      sensor.stats.latestValue !== null ? Number(sensor.stats.latestValue.toFixed(2)) : '—',
      sensor.stats.min !== null ? Number(sensor.stats.min.toFixed(2)) : '—',
      sensor.stats.avg !== null ? Number(sensor.stats.avg.toFixed(2)) : '—',
      sensor.stats.max !== null ? Number(sensor.stats.max.toFixed(2)) : '—',
      formatRangeText(sensor.range, sensor.unit),
      sensor.stats.outOfRangeCount,
      `${sensor.stats.outOfRangePercent.toFixed(1)}%`,
      sensor.hasAlerts ? 'Em alerta' : 'Normal',
    ]);

    row.height = 20;
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: COLORS.text } };
      cell.border = thinBorder;
      if (index % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebra } };
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 || colNumber === 8 ? 'left' : 'center',
      };
    });

    styleStatusCell(row.getCell(11), sensor.hasAlerts ? 'above' : 'normal');
  });

  // Inserir imagens dos gráficos abaixo da tabela de resumo
  let currentChartRow = summarySheet.rowCount + 2;
  const chartsSectionTitle = summarySheet.getCell(`A${currentChartRow}`);
  summarySheet.mergeCells(`A${currentChartRow}:K${currentChartRow}`);
  chartsSectionTitle.value = 'Gráficos das Séries Temporais';
  chartsSectionTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: COLORS.primary } };
  summarySheet.getRow(currentChartRow).height = 24;
  currentChartRow += 1;

  for (const sensor of sensors) {
    const base64Png = getChartBase64Png(sensor.id);
    if (!base64Png) continue;

    const labelCell = summarySheet.getCell(`A${currentChartRow}`);
    summarySheet.mergeCells(`A${currentChartRow}:K${currentChartRow}`);
    labelCell.value = `${sensor.name} (${formatRangeText(sensor.range, sensor.unit)})`;
    labelCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.text } };
    summarySheet.getRow(currentChartRow).height = 20;
    currentChartRow += 1;

    const imageId = workbook.addImage({
      base64: base64Png,
      extension: 'png',
    });

    summarySheet.addImage(imageId, {
      tl: { col: 0, row: currentChartRow - 1 },
      ext: { width: 680, height: 270 },
    });

    // Avança linhas suficientes para o próximo gráfico não sobrepor
    currentChartRow += 15;
  }

  // =========================================================================
  // ABA 2: Leituras
  // =========================================================================
  const readingsSheet = workbook.addWorksheet('Leituras', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  readingsSheet.columns = [
    { header: 'Data e hora', width: 20 },
    { header: 'Sensor', width: 24 },
    { header: 'Valor', width: 12 },
    { header: 'Unidade', width: 10 },
    { header: 'Limite mínimo', width: 14 },
    { header: 'Limite máximo', width: 14 },
    { header: 'Status', width: 18 },
  ];

  styleHeaderRow(readingsSheet.getRow(1));
  readingsSheet.autoFilter = 'A1:G1';

  let readingRowIdx = 0;
  for (const sensor of sensors) {
    for (const reading of sensor.readings) {
      const row = readingsSheet.addRow([
        dateTimeFormatter.format(reading.date),
        sensor.name,
        Number(reading.value.toFixed(2)),
        sensor.unit || '—',
        sensor.range.min ?? '—',
        sensor.range.max ?? '—',
        statusLabel(reading.status),
      ]);

      row.height = 19;
      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 10, color: { argb: COLORS.text } };
        cell.border = thinBorder;
        if (readingRowIdx % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebra } };
        }
        cell.alignment = {
          vertical: 'middle',
          horizontal: colNumber === 2 ? 'left' : 'center',
        };
      });

      styleStatusCell(row.getCell(7), reading.status);
      readingRowIdx += 1;
    }
  }

  // =========================================================================
  // ABA 3: Alertas
  // =========================================================================
  const alertsSheet = workbook.addWorksheet('Alertas', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  alertsSheet.columns = [
    { header: 'Data e hora', width: 20 },
    { header: 'Sensor', width: 24 },
    { header: 'Valor lido', width: 12 },
    { header: 'Unidade', width: 10 },
    { header: 'Limite mínimo', width: 14 },
    { header: 'Limite máximo', width: 14 },
    { header: 'Ocorrência', width: 18 },
  ];

  styleHeaderRow(alertsSheet.getRow(1));
  alertsSheet.autoFilter = 'A1:G1';

  if (alerts.length === 0) {
    const emptyRow = alertsSheet.addRow(['Nenhuma ocorrência fora da faixa para os filtros atuais.']);
    alertsSheet.mergeCells('A2:G2');
    emptyRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: COLORS.okText } };
  } else {
    alerts.forEach((alert, index) => {
      const row = alertsSheet.addRow([
        dateTimeFormatter.format(alert.date),
        alert.sensorName,
        Number(alert.value.toFixed(2)),
        alert.unit || '—',
        alert.min ?? '—',
        alert.max ?? '—',
        statusLabel(alert.type),
      ]);

      row.height = 19;
      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 10, color: { argb: COLORS.text } };
        cell.border = thinBorder;
        if (index % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebra } };
        }
        cell.alignment = {
          vertical: 'middle',
          horizontal: colNumber === 2 ? 'left' : 'center',
        };
      });

      styleStatusCell(row.getCell(7), alert.type);
    });
  }

  // Gerar e disparar download do arquivo .xlsx
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
