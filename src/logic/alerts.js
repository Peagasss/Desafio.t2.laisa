/**
 * Regras puras de verificação de faixa de alerta e estatísticas por sensor.
 * Mantido separado da interface para facilitar testes e alterações rápidas.
 */

/**
 * Classifica um valor numérico em relação à faixa [min, max].
 * Retorna 'below' (abaixo do mínimo), 'above' (acima do máximo) ou 'normal'.
 */
export function classifyReading(value, range) {
  if (range?.min !== null && range?.min !== undefined && value < range.min) {
    return 'below';
  }
  if (range?.max !== null && range?.max !== undefined && value > range.max) {
    return 'above';
  }
  return 'normal';
}

/**
 * Avalia todas as leituras de um sensor contra a faixa configurada
 * e calcula estatísticas resumidas para o período atual.
 */
export function evaluateSensor(sensor, customRange) {
  const range = {
    min: customRange?.min ?? sensor.defaultRange?.min ?? null,
    max: customRange?.max ?? sensor.defaultRange?.max ?? null,
  };

  const alerts = [];
  const evaluatedReadings = [];

  let minVal = Infinity;
  let maxVal = -Infinity;
  let sum = 0;

  for (const reading of sensor.readings) {
    const status = classifyReading(reading.value, range);
    evaluatedReadings.push({ ...reading, status });

    if (reading.value < minVal) minVal = reading.value;
    if (reading.value > maxVal) maxVal = reading.value;
    sum += reading.value;

    if (status !== 'normal') {
      alerts.push({
        sensorId: sensor.id,
        sensorName: sensor.name,
        unit: sensor.unit,
        timestamp: reading.timestamp,
        date: reading.date,
        value: reading.value,
        type: status, // 'below' | 'above'
        min: range.min,
        max: range.max,
      });
    }
  }

  const count = evaluatedReadings.length;
  const outOfRangeCount = alerts.length;
  const outOfRangePercent = count > 0 ? (outOfRangeCount / count) * 100 : 0;
  const latest = count > 0 ? evaluatedReadings[count - 1] : null;

  return {
    ...sensor,
    range,
    readings: evaluatedReadings,
    alerts,
    hasAlerts: outOfRangeCount > 0,
    stats: {
      count,
      min: count > 0 ? minVal : null,
      max: count > 0 ? maxVal : null,
      avg: count > 0 ? sum / count : null,
      latestValue: latest ? latest.value : null,
      latestTimestamp: latest ? latest.timestamp : null,
      latestStatus: latest ? latest.status : 'normal',
      outOfRangeCount,
      outOfRangePercent,
    },
  };
}

/**
 * Avalia o conjunto completo de sensores e retorna tanto os sensores avaliados
 * quanto o resumo global para os KPIs e o banner de alertas.
 */
export function evaluateAllSensors(sensors, customRangesById = {}) {
  const evaluatedSensors = sensors.map((sensor) =>
    evaluateSensor(sensor, customRangesById[sensor.id])
  );

  const allAlerts = evaluatedSensors
    .flatMap((sensor) => sensor.alerts)
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  const totalReadings = evaluatedSensors.reduce((acc, s) => acc + s.stats.count, 0);
  const sensorsInAlert = evaluatedSensors.filter((s) => s.hasAlerts).length;

  return {
    sensors: evaluatedSensors,
    allAlerts,
    summary: {
      totalSensors: evaluatedSensors.length,
      sensorsInAlert,
      totalReadings,
      totalAlerts: allAlerts.length,
    },
  };
}
