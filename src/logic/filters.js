/**
 * Funções puras de filtragem por período e por status de alerta.
 */

/**
 * Retorna a menor e a maior data presentes em todos os sensores carregados.
 */
export function getDatasetTimeBounds(sensors) {
  let minTime = Infinity;
  let maxTime = -Infinity;

  for (const sensor of sensors) {
    for (const reading of sensor.readings) {
      const time = reading.date.getTime();
      if (time < minTime) minTime = time;
      if (time > maxTime) maxTime = time;
    }
  }

  if (!Number.isFinite(minTime) || !Number.isFinite(maxTime)) {
    return { minDate: null, maxDate: null };
  }

  return {
    minDate: new Date(minTime),
    maxDate: new Date(maxTime),
  };
}

/**
 * Filtra as leituras de cada sensor mantendo apenas registros dentro de [startDate, endDate].
 */
export function filterSensorsByPeriod(sensors, startDate, endDate) {
  const startMs = startDate ? startDate.getTime() : null;
  const endMs = endDate ? endDate.getTime() : null;

  return sensors.map((sensor) => {
    const filteredReadings = sensor.readings.filter((reading) => {
      const time = reading.date.getTime();
      if (startMs !== null && time < startMs) return false;
      if (endMs !== null && time > endMs) return false;
      return true;
    });

    return {
      ...sensor,
      readings: filteredReadings,
    };
  });
}

/**
 * Filtra os sensores já avaliados para mostrar apenas os que possuem alertas ativos.
 */
export function filterSensorsByAlertStatus(evaluatedSensors, onlyAlerts) {
  if (!onlyAlerts) return evaluatedSensors;
  return evaluatedSensors.filter((sensor) => sensor.hasAlerts);
}

/**
 * Formata um Date para o formato aceito pelo input HTML datetime-local (YYYY-MM-DDTHH:mm).
 */
export function toDateTimeLocalValue(date) {
  if (!date) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
