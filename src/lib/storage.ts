import type {
  AutoIncrementTable,
  BackupPayload,
  DatabaseTables,
  StoredDatabase,
  ThemeMode,
  ValidationResult,
} from '../types/database';
import defaultSeed from '../../data/irontrack-seed-uy.json';

export const DB_STORAGE_KEY = 'irontrack_db_v1';
export const SESSION_STORAGE_KEY = 'irontrack_session_user_id';
export const THEME_STORAGE_KEY = 'irontrack_theme';
export const SCHEMA_VERSION = 2;

export const TABLE_KEYS: (keyof DatabaseTables)[] = [
  'herramientas',
  'ejercicios',
  'grupos_musculares',
  'musculos',
  'usuarios',
  'rutinas',
  'musculos_por_ejercicio',
  'ejercicios_por_rutina',
  'historial_de_rutinas',
  'herramientas_por_ejercicio',
  'ejercicios_realizados',
];

const AUTOINCREMENT_TABLES: AutoIncrementTable[] = [
  'herramientas',
  'ejercicios',
  'grupos_musculares',
  'musculos',
  'usuarios',
  'rutinas',
  'ejercicios_por_rutina',
  'historial_de_rutinas',
  'ejercicios_realizados',
];

export function createSeedTables(): DatabaseTables {
  const validated = validateBackupObject(defaultSeed);
  if (validated.valid && validated.tables) {
    return structuredClone(validated.tables);
  }
  const now = new Date().toISOString();
  return {
    herramientas: [],
    ejercicios: [],
    grupos_musculares: [],
    musculos: [],
    usuarios: [
      {
        id: 1,
        usuario: 'admin',
        contrasena: 'admin',
        es_administrador: true,
        creado: now,
      },
      {
        id: 2,
        usuario: 'usuario',
        contrasena: '1234',
        es_administrador: false,
        creado: now,
      },
    ],
    rutinas: [],
    musculos_por_ejercicio: [],
    ejercicios_por_rutina: [],
    historial_de_rutinas: [],
    herramientas_por_ejercicio: [],
    ejercicios_realizados: [],
  };
}

export function computeCounters(tables: DatabaseTables): Record<AutoIncrementTable, number> {
  const counters = {} as Record<AutoIncrementTable, number>;
  for (const key of AUTOINCREMENT_TABLES) {
    const rows = tables[key] as Array<{ id: number }>;
    let maxId = 0;
    for (const row of rows) {
      if (typeof row.id === 'number' && Number.isFinite(row.id) && row.id > maxId) {
        maxId = row.id;
      }
    }
    counters[key] = maxId;
  }
  return counters;
}

export function nextId(db: StoredDatabase, table: AutoIncrementTable): { id: number; counters: Record<AutoIncrementTable, number> } {
  const rows = db.tables[table] as Array<{ id: number }>;
  let maxId = db.counters[table] ?? 0;
  for (const row of rows) {
    if (row.id > maxId) maxId = row.id;
  }
  const id = maxId + 1;
  return {
    id,
    counters: {
      ...db.counters,
      [table]: id,
    },
  };
}

export function createInitialDatabase(): StoredDatabase {
  const tables = createSeedTables();
  return {
    schemaVersion: SCHEMA_VERSION,
    counters: computeCounters(tables),
    tables,
  };
}

export function loadDatabase(): StoredDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as StoredDatabase;
    if (!parsed || typeof parsed !== 'object' || !parsed.tables) {
      const initial = createInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    const validation = validateBackupObject(parsed.tables);
    if (!validation.valid || !validation.tables) {
      const initial = createInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    const t = validation.tables;
    const isEmptyCatalogAndUserData =
      t.herramientas.length === 0 &&
      t.grupos_musculares.length === 0 &&
      t.musculos.length === 0 &&
      t.ejercicios.length === 0 &&
      t.rutinas.length === 0 &&
      t.historial_de_rutinas.length === 0;
    if (isEmptyCatalogAndUserData) {
      const initial = createInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      counters: computeCounters(validation.tables),
      tables: validation.tables,
    };
  } catch {
    const initial = createInitialDatabase();
    saveDatabase(initial);
    return initial;
  }
}

export function saveDatabase(db: StoredDatabase): void {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

export function loadSessionUserId(): number | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: number | null): void {
  if (userId === null) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } else {
    localStorage.setItem(SESSION_STORAGE_KEY, String(userId));
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme: ThemeMode): void {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0E1012');
  } else {
    root.classList.remove('dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#F6F7F8');
  }
}

export function buildBackupPayload(tables: DatabaseTables): BackupPayload {
  return {
    app: 'IronTrack',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: tables,
  };
}

export function downloadBackupJson(tables: DatabaseTables): string {
  const payload = buildBackupPayload(tables);
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `irontrack-backup-${dateStr}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return filename;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || value === undefined || typeof value === 'string';
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || value === undefined || (typeof value === 'number' && Number.isFinite(value));
}

export function validateBackupObject(input: unknown): ValidationResult {
  if (!isObject(input)) {
    return { valid: false, error: 'El archivo JSON no contiene un objeto válido.' };
  }

  // Support wrapped { data: { ... } }, { tables: { ... } }, and flat { herramientas: [...], ... }
  const source = isObject(input.data)
    ? input.data
    : isObject(input.tables)
      ? input.tables
      : input;

  for (const key of TABLE_KEYS) {
    if (!Array.isArray(source[key])) {
      return {
        valid: false,
        error: `Falta la tabla requerida "${key}" o no es una lista válida.`,
      };
    }
  }

  const tables: DatabaseTables = {
    herramientas: [],
    ejercicios: [],
    grupos_musculares: [],
    musculos: [],
    usuarios: [],
    rutinas: [],
    musculos_por_ejercicio: [],
    ejercicios_por_rutina: [],
    historial_de_rutinas: [],
    herramientas_por_ejercicio: [],
    ejercicios_realizados: [],
  };

  for (const row of source.herramientas as unknown[]) {
    if (!isObject(row) || !isPositiveInt(row.id) || typeof row.nombre !== 'string' || !isNullableString(row.descripcion)) {
      return { valid: false, error: 'Registro inválido en la tabla "herramientas".' };
    }
    tables.herramientas.push({
      id: row.id,
      nombre: row.nombre,
      descripcion: row.descripcion ?? null,
    });
  }

  for (const row of source.ejercicios as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.id) ||
      typeof row.nombre !== 'string' ||
      !isNullableString(row.descripcion) ||
      !isNullableString(row.tecnica) ||
      (row.requiere_maquina !== undefined && typeof row.requiere_maquina !== 'boolean')
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "ejercicios".' };
    }
    tables.ejercicios.push({
      id: row.id,
      nombre: row.nombre,
      descripcion: row.descripcion ?? null,
      tecnica: row.tecnica ?? null,
      requiere_maquina: row.requiere_maquina ?? false,
    });
  }

  for (const row of source.grupos_musculares as unknown[]) {
    if (!isObject(row) || !isPositiveInt(row.id) || typeof row.nombre !== 'string') {
      return { valid: false, error: 'Registro inválido en la tabla "grupos_musculares".' };
    }
    tables.grupos_musculares.push({
      id: row.id,
      nombre: row.nombre,
    });
  }

  for (const row of source.musculos as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.id) ||
      typeof row.nombre !== 'string' ||
      !isPositiveInt(row.grupo_muscular_id)
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "musculos".' };
    }
    tables.musculos.push({
      id: row.id,
      nombre: row.nombre,
      grupo_muscular_id: row.grupo_muscular_id,
    });
  }

  for (const row of source.usuarios as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.id) ||
      typeof row.usuario !== 'string' ||
      typeof row.contrasena !== 'string' ||
      typeof row.es_administrador !== 'boolean' ||
      typeof row.creado !== 'string'
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "usuarios".' };
    }
    tables.usuarios.push({
      id: row.id,
      usuario: row.usuario,
      contrasena: row.contrasena,
      es_administrador: row.es_administrador,
      creado: row.creado,
    });
  }

  if (tables.usuarios.length === 0) {
    return {
      valid: false,
      error: 'El respaldo debe contener al menos un usuario en la tabla "usuarios".',
    };
  }

  for (const row of source.rutinas as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.id) ||
      typeof row.nombre !== 'string' ||
      !isNullableString(row.descripcion) ||
      !isPositiveInt(row.usuario_id)
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "rutinas".' };
    }
    tables.rutinas.push({
      id: row.id,
      nombre: row.nombre,
      descripcion: row.descripcion ?? null,
      usuario_id: row.usuario_id,
    });
  }

  const seenExerciseMuscles = new Set<string>();
  for (const row of source.musculos_por_ejercicio as unknown[]) {
    const validRol =
      row &&
      isObject(row) &&
      (row.rol === undefined || row.rol === 'principal' || row.rol === 'secundario');
    if (
      !isObject(row) ||
      !isPositiveInt(row.ejercicio_id) ||
      !isPositiveInt(row.musculo_id) ||
      !validRol
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "musculos_por_ejercicio".' };
    }
    const pairKey = `${row.ejercicio_id}:${row.musculo_id}`;
    if (seenExerciseMuscles.has(pairKey)) continue;
    seenExerciseMuscles.add(pairKey);
    tables.musculos_por_ejercicio.push({
      ejercicio_id: row.ejercicio_id,
      musculo_id: row.musculo_id,
      rol: row.rol === 'secundario' ? 'secundario' : 'principal',
    });
  }

  for (const row of source.ejercicios_por_rutina as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.id) ||
      !isPositiveInt(row.rutina_id) ||
      !isPositiveInt(row.ejercicio_id) ||
      !isNullableNumber(row.objetivo_sets) ||
      !isNullableNumber(row.objetivo_repeticiones) ||
      !isNullableNumber(row.orden)
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "ejercicios_por_rutina".' };
    }
    tables.ejercicios_por_rutina.push({
      id: row.id,
      rutina_id: row.rutina_id,
      ejercicio_id: row.ejercicio_id,
      objetivo_sets: row.objetivo_sets ?? null,
      objetivo_repeticiones: row.objetivo_repeticiones ?? null,
      orden: row.orden ?? null,
    });
  }

  for (const row of source.historial_de_rutinas as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.id) ||
      !isPositiveInt(row.rutina_id) ||
      typeof row.ejecutada !== 'boolean' ||
      !isNullableString(row.fecha_planificada) ||
      !isNullableString(row.fecha_ejecutada) ||
      !isNullableString(row.notas) ||
      !isPositiveInt(row.usuario_id)
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "historial_de_rutinas".' };
    }
    tables.historial_de_rutinas.push({
      id: row.id,
      rutina_id: row.rutina_id,
      ejecutada: row.ejecutada,
      fecha_planificada: row.fecha_planificada ?? null,
      fecha_ejecutada: row.fecha_ejecutada ?? null,
      notas: row.notas ?? null,
      usuario_id: row.usuario_id,
    });
  }

  for (const row of source.herramientas_por_ejercicio as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.ejercicio_id) ||
      !isPositiveInt(row.herramienta_id) ||
      !isNullableNumber(row.cantidad) ||
      !isNullableNumber(row.angulo)
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "herramientas_por_ejercicio".' };
    }
    tables.herramientas_por_ejercicio.push({
      ejercicio_id: row.ejercicio_id,
      herramienta_id: row.herramienta_id,
      cantidad: row.cantidad ?? null,
      angulo: row.angulo ?? null,
    });
  }

  for (const row of source.ejercicios_realizados as unknown[]) {
    if (
      !isObject(row) ||
      !isPositiveInt(row.id) ||
      !isPositiveInt(row.ejercicio_de_rutina_id) ||
      !isPositiveInt(row.historial_rutina_id) ||
      !isNullableNumber(row.sets_realizados) ||
      !isNullableNumber(row.repeticiones_alcanzadas_en_ultimo_set) ||
      !isNullableNumber(row.peso_objetivo_kg) ||
      !isNullableNumber(row.peso_inicial_kg) ||
      !isNullableNumber(row.peso_final_kg) ||
      !isNullableString(row.notas)
    ) {
      return { valid: false, error: 'Registro inválido en la tabla "ejercicios_realizados".' };
    }
    tables.ejercicios_realizados.push({
      id: row.id,
      ejercicio_de_rutina_id: row.ejercicio_de_rutina_id,
      sets_realizados: row.sets_realizados ?? null,
      repeticiones_alcanzadas_en_ultimo_set: row.repeticiones_alcanzadas_en_ultimo_set ?? null,
      peso_objetivo_kg: row.peso_objetivo_kg ?? null,
      peso_inicial_kg: row.peso_inicial_kg ?? null,
      peso_final_kg: row.peso_final_kg ?? null,
      notas: row.notas ?? null,
      historial_rutina_id: row.historial_rutina_id,
    });
  }

  const summary = {} as Record<keyof DatabaseTables, number>;
  for (const key of TABLE_KEYS) {
    summary[key] = tables[key].length;
  }

  return { valid: true, tables, summary };
}
