export interface Herramienta {
  id: number;
  nombre: string;
  descripcion: string | null;
}

export interface Ejercicio {
  id: number;
  nombre: string;
  descripcion: string | null;
  tecnica: string | null;
  requiere_maquina: boolean;
}

export interface GrupoMuscular {
  id: number;
  nombre: string;
}

export interface Musculo {
  id: number;
  nombre: string;
  grupo_muscular_id: number;
}

export interface Usuario {
  id: number;
  usuario: string;
  contrasena: string;
  es_administrador: boolean;
  creado: string;
}

export interface Rutina {
  id: number;
  nombre: string;
  descripcion: string | null;
  usuario_id: number;
}

export type MusculoRol = 'principal' | 'secundario';

export interface MusculoPorEjercicio {
  ejercicio_id: number;
  musculo_id: number;
  rol: MusculoRol;
}

export interface EjercicioPorRutina {
  id: number;
  rutina_id: number;
  ejercicio_id: number;
  objetivo_sets: number | null;
  objetivo_repeticiones: number | null;
  orden: number | null;
}

export interface HistorialDeRutina {
  id: number;
  rutina_id: number;
  ejecutada: boolean;
  fecha_planificada: string | null;
  fecha_ejecutada: string | null;
  notas: string | null;
  usuario_id: number;
}

export interface HerramientaPorEjercicio {
  ejercicio_id: number;
  herramienta_id: number;
  cantidad: number | null;
  angulo: number | null;
}

export interface EjercicioRealizado {
  id: number;
  ejercicio_de_rutina_id: number;
  sets_realizados: number | null;
  repeticiones_alcanzadas_en_ultimo_set: number | null;
  peso_objetivo_kg: number | null;
  peso_inicial_kg: number | null;
  peso_final_kg: number | null;
  notas: string | null;
  historial_rutina_id: number;
}

export interface DatabaseTables {
  herramientas: Herramienta[];
  ejercicios: Ejercicio[];
  grupos_musculares: GrupoMuscular[];
  musculos: Musculo[];
  usuarios: Usuario[];
  rutinas: Rutina[];
  musculos_por_ejercicio: MusculoPorEjercicio[];
  ejercicios_por_rutina: EjercicioPorRutina[];
  historial_de_rutinas: HistorialDeRutina[];
  herramientas_por_ejercicio: HerramientaPorEjercicio[];
  ejercicios_realizados: EjercicioRealizado[];
}

export type AutoIncrementTable =
  | 'herramientas'
  | 'ejercicios'
  | 'grupos_musculares'
  | 'musculos'
  | 'usuarios'
  | 'rutinas'
  | 'ejercicios_por_rutina'
  | 'historial_de_rutinas'
  | 'ejercicios_realizados';

export interface StoredDatabase {
  schemaVersion: number;
  counters: Record<AutoIncrementTable, number>;
  tables: DatabaseTables;
}

export interface BackupPayload {
  app: 'IronTrack';
  version: number;
  exportedAt: string;
  data: DatabaseTables;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  tables?: DatabaseTables;
  summary?: Record<keyof DatabaseTables, number>;
}

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  details?: string[];
  data?: T;
}

export type ThemeMode = 'dark' | 'light';
