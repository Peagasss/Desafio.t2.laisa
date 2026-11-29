/**
 * Camada isolada de leitura, validação e normalização do JSON de sensores.
 *
 * Por que esta camada existe?
 * Como o arquivo oficial pode variar na nomenclatura dos campos (em português ou inglês)
 * ou na organização (agrupado por sensor ou em lista plana de leituras), centralizamos
 * toda a adaptação aqui. O restante da aplicação sempre consome o mesmo formato interno.
 */

const TIMESTAMP_KEYS = ['timestamp', 'data', 'data_hora', 'dataHora', 'datetime', 'time', 'date', 'horario'];
const VALUE_KEYS = ['valor', 'value', 'medicao', 'leitura', 'reading', 'v'];
const SENSOR_NAME_KEYS = ['nome', 'name', 'sensor', 'tipo', 'type', 'label', 'parametro'];
const SENSOR_ID_KEYS = ['id', 'sensor_id', 'sensorId', 'codigo', 'code'];
const UNIT_KEYS = ['unidade', 'unit', 'medida'];
const READINGS_KEYS = ['leituras', 'readings', 'dados', 'data', 'registros', 'records', 'series', 'valores', 'values'];

function pickFirst(obj, keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      return obj[key];
    }
  }
  return undefined;
}

function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'sensor';
}

function toFiniteNumber(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = typeof raw === 'number' ? raw : Number(String(raw).replace(',', '.'));
  return Number.isFinite(num) ? num : null;
}

function parseDate(raw) {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  if (typeof raw === 'number') {
    // Suporta timestamp em segundos (10 dígitos) ou milissegundos (13 dígitos)
    const ms = raw < 1e12 ? raw * 1000 : raw;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    const date = new Date(raw.trim());
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function extractExplicitRange(sensorObj) {
  const rangeObj = sensorObj.faixa || sensorObj.range || sensorObj.limites || sensorObj.limits;
  const min = toFiniteNumber(
    rangeObj?.min ?? rangeObj?.minimo ?? sensorObj.min ?? sensorObj.minimo ?? sensorObj.limite_min ?? sensorObj.minValue
  );
  const max = toFiniteNumber(
    rangeObj?.max ?? rangeObj?.maximo ?? sensorObj.max ?? sensorObj.maximo ?? sensorObj.limite_max ?? sensorObj.maxValue
  );
  return { min, max };
}

/**
 * Quando o JSON não fornece limites explícitos, calcula uma faixa inicial
 * baseada em média ± 1,5 desvio padrão para permitir alertas imediatos
 * (o usuário pode ajustar manualmente na interface a qualquer momento).
 */
function inferDefaultRange(readings) {
  if (readings.length === 0) return { min: null, max: null };

  const values = readings.map((r) => r.value);
  const avg = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - avg) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);

  if (stdDev === 0) {
    const margin = Math.max(Math.abs(avg) * 0.1, 1);
    return {
      min: Number((avg - margin).toFixed(1)),
      max: Number((avg + margin).toFixed(1)),
    };
  }

  const allNonNegative = values.every((v) => v >= 0);
  const rawMin = avg - 1.5 * stdDev;

  return {
    min: Number((allNonNegative ? Math.max(0, rawMin) : rawMin).toFixed(1)),
    max: Number((avg + 1.5 * stdDev).toFixed(1)),
  };
}

function normalizeReadings(rawReadings, sensorLabel, warnings) {
  const normalized = [];

  for (const item of rawReadings) {
    if (!item || typeof item !== 'object') {
      warnings.push(`Leitura ignorada em "${sensorLabel}": formato inválido.`);
      continue;
    }

    const rawTime = pickFirst(item, TIMESTAMP_KEYS);
    const rawValue = pickFirst(item, VALUE_KEYS);
    const date = parseDate(rawTime);
    const value = toFiniteNumber(rawValue);

    if (!date || value === null) {
      warnings.push(`Leitura ignorada em "${sensorLabel}": data ou valor ausente/inválido.`);
      continue;
    }

    normalized.push({
      timestamp: date.toISOString(),
      date,
      value,
    });
  }

  normalized.sort((a, b) => a.date.getTime() - b.date.getTime());
  return normalized;
}

/**
 * Formato A: lista de objetos de sensores, cada um contendo seu array de leituras.
 */
function parseGroupedSensors(list, warnings) {
  const sensors = [];

  list.forEach((item, index) => {
    const rawReadings = pickFirst(item, READINGS_KEYS);
    if (!Array.isArray(rawReadings)) {
      warnings.push(`Sensor na posição ${index + 1} ignorado: lista de leituras ausente.`);
      return;
    }

    const name = String(pickFirst(item, SENSOR_NAME_KEYS) ?? `Sensor ${index + 1}`);
    const id = String(pickFirst(item, SENSOR_ID_KEYS) ?? slugify(name));
    const unit = String(pickFirst(item, UNIT_KEYS) ?? '');
    const readings = normalizeReadings(rawReadings, name, warnings);

    const explicit = extractExplicitRange(item);
    const inferred = inferDefaultRange(readings);

    sensors.push({
      id,
      name,
      unit,
      defaultRange: {
        min: explicit.min ?? inferred.min,
        max: explicit.max ?? inferred.max,
      },
      hasExplicitRange: explicit.min !== null || explicit.max !== null,
      readings,
    });
  });

  return sensors;
}

/**
 * Formato B: lista plana de registros onde cada item tem sensor, timestamp e valor.
 */
function parseFlatReadings(list, warnings) {
  const grouped = new Map();

  for (const item of list) {
    const sensorName = pickFirst(item, SENSOR_NAME_KEYS) ?? pickFirst(item, SENSOR_ID_KEYS);
    if (!sensorName) continue;

    const id = String(pickFirst(item, SENSOR_ID_KEYS) ?? slugify(sensorName));
    if (!grouped.has(id)) {
      grouped.set(id, {
        id,
        name: String(sensorName),
        unit: String(pickFirst(item, UNIT_KEYS) ?? ''),
        explicitRange: extractExplicitRange(item),
        rawReadings: [],
      });
    }
    grouped.get(id).rawReadings.push(item);
  }

  return Array.from(grouped.values()).map((entry) => {
    const readings = normalizeReadings(entry.rawReadings, entry.name, warnings);
    const inferred = inferDefaultRange(readings);
    return {
      id: entry.id,
      name: entry.name,
      unit: entry.unit,
      defaultRange: {
        min: entry.explicitRange.min ?? inferred.min,
        max: entry.explicitRange.max ?? inferred.max,
      },
      hasExplicitRange: entry.explicitRange.min !== null || entry.explicitRange.max !== null,
      readings,
    };
  });
}

/**
 * Formato C: tabela por timestamp onde cada chave numérica é um sensor
 * (ex.: { timestamp: "...", temperatura: 24.5, umidade: 60 }).
 */
function parseWideTable(list, warnings) {
  const grouped = new Map();

  for (const row of list) {
    const rawTime = pickFirst(row, TIMESTAMP_KEYS);
    const date = parseDate(rawTime);
    if (!date) {
      warnings.push('Registro ignorado: campo de data/hora ausente ou inválido.');
      continue;
    }

    for (const [key, rawVal] of Object.entries(row)) {
      if (TIMESTAMP_KEYS.includes(key)) continue;
      const value = toFiniteNumber(rawVal);
      if (value === null) continue;

      const id = slugify(key);
      if (!grouped.has(id)) {
        grouped.set(id, {
          id,
          name: key.replace(/[_-]+/g, ' '),
          unit: '',
          readings: [],
        });
      }
      grouped.get(id).readings.push({
        timestamp: date.toISOString(),
        date,
        value,
      });
    }
  }

  return Array.from(grouped.values()).map((entry) => {
    entry.readings.sort((a, b) => a.date.getTime() - b.date.getTime());
    return {
      id: entry.id,
      name: entry.name,
      unit: entry.unit,
      defaultRange: inferDefaultRange(entry.readings),
      hasExplicitRange: false,
      readings: entry.readings,
    };
  });
}

/**
 * Valida e normaliza qualquer JSON de sensores suportado para o formato interno da aplicação.
 * Lança um erro com mensagem amigável em português se o arquivo não puder ser interpretado.
 */
export function parseSensorsJson(rawData) {
  if (!rawData || (typeof rawData !== 'object' && !Array.isArray(rawData))) {
    throw new Error('O arquivo JSON precisa conter um objeto ou uma lista de sensores/leituras.');
  }

  const warnings = [];
  const metadata = {
    title: typeof rawData.titulo === 'string' ? rawData.titulo : (typeof rawData.title === 'string' ? rawData.title : null),
    source: typeof rawData.origem === 'string' ? rawData.origem : (typeof rawData.source === 'string' ? rawData.source : null),
    isDemo: Boolean(rawData.demonstrativo || rawData.demo),
  };

  let list = null;
  if (Array.isArray(rawData)) {
    list = rawData;
  } else {
    const candidate =
      rawData.sensores ??
      rawData.sensors ??
      pickFirst(rawData, READINGS_KEYS);

    if (Array.isArray(candidate)) {
      list = candidate;
    }
  }

  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('Nenhum dado de sensor encontrado no JSON. Verifique se o arquivo possui listas de sensores ou leituras.');
  }

  const firstItem = list.find((item) => item && typeof item === 'object');
  if (!firstItem) {
    throw new Error('Os itens do JSON não possuem uma estrutura válida de objeto.');
  }

  let sensors = [];
  const hasNestedReadings = Array.isArray(pickFirst(firstItem, READINGS_KEYS));
  const hasFlatSensorAndValue =
    pickFirst(firstItem, TIMESTAMP_KEYS) !== undefined &&
    pickFirst(firstItem, VALUE_KEYS) !== undefined &&
    (pickFirst(firstItem, SENSOR_NAME_KEYS) !== undefined || pickFirst(firstItem, SENSOR_ID_KEYS) !== undefined);

  if (hasNestedReadings) {
    sensors = parseGroupedSensors(list, warnings);
  } else if (hasFlatSensorAndValue) {
    sensors = parseFlatReadings(list, warnings);
  } else if (pickFirst(firstItem, TIMESTAMP_KEYS) !== undefined) {
    sensors = parseWideTable(list, warnings);
  } else {
    throw new Error(
      'Estrutura de JSON não reconhecida. Esperava-se uma lista de sensores com leituras ou registros contendo data/hora e valor.'
    );
  }

  const validSensors = sensors.filter((s) => s.readings.length > 0);
  if (validSensors.length === 0) {
    throw new Error('Foram encontrados sensores, mas nenhuma leitura válida (com data/hora e valor numérico) pôde ser carregada.');
  }

  return {
    metadata,
    sensors: validSensors,
    warnings,
  };
}
