import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActionResult,
  DatabaseTables,
  Ejercicio,
  EjercicioPorRutina,
  EjercicioRealizado,
  GrupoMuscular,
  Herramienta,
  HistorialDeRutina,
  Musculo,
  MusculoRol,
  Rutina,
  StoredDatabase,
  ThemeMode,
  Usuario,
} from '../types/database';
import {
  applyTheme,
  computeCounters,
  downloadBackupJson,
  loadDatabase,
  loadSessionUserId,
  loadTheme,
  nextId,
  saveDatabase,
  saveSessionUserId,
  SCHEMA_VERSION,
} from '../lib/storage';
import { getTodayInputDate } from '../lib/format';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export interface EjercicioToolInput {
  herramienta_id: number;
  cantidad: number | null;
  angulo: number | null;
}

export interface EjercicioMuscleInput {
  musculo_id: number;
  rol: MusculoRol;
}

export interface EjercicioPayload {
  nombre: string;
  descripcion: string | null;
  tecnica: string | null;
  requiere_maquina: boolean;
  musculos: EjercicioMuscleInput[];
  herramientas: EjercicioToolInput[];
}

export interface EjercicioRealizadoPayload {
  sets_realizados: number | null;
  repeticiones_alcanzadas_en_ultimo_set: number | null;
  peso_objetivo_kg: number | null;
  peso_inicial_kg: number | null;
  peso_final_kg: number | null;
  notas: string | null;
}

interface AppContextValue {
  db: DatabaseTables;
  currentUser: Usuario | null;
  theme: ThemeMode;
  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: number) => void;
  toggleTheme: () => void;
  login: (usuario: string, contrasena: string) => ActionResult<Usuario>;
  logout: () => void;
  exportBackup: () => string;
  importBackup: (tables: DatabaseTables) => { sessionKept: boolean };

  // Admin: Grupos Musculares
  createGrupoMuscular: (nombre: string) => ActionResult<GrupoMuscular>;
  updateGrupoMuscular: (id: number, nombre: string) => ActionResult<GrupoMuscular>;
  deleteGrupoMuscular: (id: number) => ActionResult;

  // Admin: Musculos
  createMusculo: (nombre: string, grupo_muscular_id: number) => ActionResult<Musculo>;
  updateMusculo: (id: number, nombre: string, grupo_muscular_id: number) => ActionResult<Musculo>;
  deleteMusculo: (id: number) => ActionResult;

  // Admin: Herramientas
  createHerramienta: (nombre: string, descripcion: string | null) => ActionResult<Herramienta>;
  updateHerramienta: (id: number, nombre: string, descripcion: string | null) => ActionResult<Herramienta>;
  deleteHerramienta: (id: number) => ActionResult;

  // Admin: Ejercicios
  createEjercicio: (payload: EjercicioPayload) => ActionResult<Ejercicio>;
  updateEjercicio: (id: number, payload: EjercicioPayload) => ActionResult<Ejercicio>;
  deleteEjercicio: (id: number) => ActionResult;

  // User: Rutinas
  createRutina: (nombre: string, descripcion: string | null) => ActionResult<Rutina>;
  updateRutina: (id: number, nombre: string, descripcion: string | null) => ActionResult<Rutina>;
  deleteRutina: (id: number) => ActionResult;

  // User: Ejercicios por Rutina
  addEjercicioARutina: (
    rutina_id: number,
    ejercicio_id: number,
    objetivo_sets: number | null,
    objetivo_repeticiones: number | null
  ) => ActionResult<EjercicioPorRutina>;
  updateEjercicioPorRutina: (
    id: number,
    objetivo_sets: number | null,
    objetivo_repeticiones: number | null
  ) => ActionResult<EjercicioPorRutina>;
  reorderEjerciciosDeRutina: (rutina_id: number, orderedIds: number[]) => void;
  removeEjercicioDeRutina: (id: number) => ActionResult;

  // User: Planificacion, Entrenamiento & Historial
  planificarRutina: (
    rutina_id: number,
    fecha_planificada: string,
    notas: string | null
  ) => ActionResult<HistorialDeRutina>;
  iniciarRutinaAhora: (rutina_id: number) => ActionResult<HistorialDeRutina>;
  upsertEjercicioRealizado: (
    historial_rutina_id: number,
    ejercicio_de_rutina_id: number,
    payload: EjercicioRealizadoPayload
  ) => EjercicioRealizado | null;
  updateHistorialMeta: (
    historial_id: number,
    patch: { notas?: string | null; fecha_planificada?: string | null }
  ) => void;
  finalizarEntrenamiento: (historial_id: number, notas: string | null) => ActionResult<HistorialDeRutina>;
  deleteHistorial: (historial_id: number) => ActionResult;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [storedDb, setStoredDb] = useState<StoredDatabase>(() => loadDatabase());
  const [sessionUserId, setSessionUserId] = useState<number | null>(() => loadSessionUserId());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounter = useRef(1);
  const dbRef = useRef(storedDb);
  dbRef.current = storedDb;

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const currentUser = useMemo(() => {
    if (sessionUserId === null) return null;
    return storedDb.tables.usuarios.find((u) => u.id === sessionUserId) ?? null;
  }, [sessionUserId, storedDb.tables.usuarios]);

  useEffect(() => {
    if (sessionUserId !== null && !currentUser) {
      saveSessionUserId(null);
      setSessionUserId(null);
    }
  }, [sessionUserId, currentUser]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = toastCounter.current++;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const commitDb = useCallback((updater: (prev: StoredDatabase) => StoredDatabase) => {
    const next = updater(dbRef.current);
    dbRef.current = next;
    saveDatabase(next);
    setStoredDb(next);
    return next;
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const login = useCallback((usuario: string, contrasena: string): ActionResult<Usuario> => {
    const cleanUser = usuario.trim();
    const match = dbRef.current.tables.usuarios.find(
      (u) => u.usuario === cleanUser && u.contrasena === contrasena
    );
    if (!match) {
      return { ok: false, error: 'Usuario o contraseña incorrectos.' };
    }
    saveSessionUserId(match.id);
    setSessionUserId(match.id);
    return { ok: true, data: match };
  }, []);

  const logout = useCallback(() => {
    saveSessionUserId(null);
    setSessionUserId(null);
  }, []);

  const exportBackup = useCallback(() => {
    return downloadBackupJson(dbRef.current.tables);
  }, []);

  const importBackup = useCallback(
    (tables: DatabaseTables): { sessionKept: boolean } => {
      const next: StoredDatabase = {
        schemaVersion: SCHEMA_VERSION,
        counters: computeCounters(tables),
        tables,
      };
      dbRef.current = next;
      saveDatabase(next);
      setStoredDb(next);

      const exists =
        sessionUserId !== null && tables.usuarios.some((u) => u.id === sessionUserId);
      if (!exists) {
        saveSessionUserId(null);
        setSessionUserId(null);
        return { sessionKept: false };
      }
      return { sessionKept: true };
    },
    [sessionUserId]
  );

  // --- ADMIN: GRUPOS MUSCULARES ---
  const createGrupoMuscular = useCallback(
    (nombre: string): ActionResult<GrupoMuscular> => {
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre del grupo muscular es obligatorio.' };
      let created!: GrupoMuscular;
      commitDb((prev) => {
        const { id, counters } = nextId(prev, 'grupos_musculares');
        created = { id, nombre: clean };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            grupos_musculares: [...prev.tables.grupos_musculares, created],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb]
  );

  const updateGrupoMuscular = useCallback(
    (id: number, nombre: string): ActionResult<GrupoMuscular> => {
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre del grupo muscular es obligatorio.' };
      let updated: GrupoMuscular | undefined;
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          grupos_musculares: prev.tables.grupos_musculares.map((g) => {
            if (g.id === id) {
              updated = { ...g, nombre: clean };
              return updated;
            }
            return g;
          }),
        },
      }));
      if (!updated) return { ok: false, error: 'Grupo muscular no encontrado.' };
      return { ok: true, data: updated };
    },
    [commitDb]
  );

  const deleteGrupoMuscular = useCallback(
    (id: number): ActionResult => {
      const dependents = dbRef.current.tables.musculos.filter((m) => m.grupo_muscular_id === id);
      if (dependents.length > 0) {
        return {
          ok: false,
          error: `No se puede eliminar porque tiene ${dependents.length} músculo(s) asociado(s).`,
          details: dependents.map((m) => m.nombre),
        };
      }
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          grupos_musculares: prev.tables.grupos_musculares.filter((g) => g.id !== id),
        },
      }));
      return { ok: true };
    },
    [commitDb]
  );

  // --- ADMIN: MUSCULOS ---
  const createMusculo = useCallback(
    (nombre: string, grupo_muscular_id: number): ActionResult<Musculo> => {
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre del músculo es obligatorio.' };
      if (!dbRef.current.tables.grupos_musculares.some((g) => g.id === grupo_muscular_id)) {
        return { ok: false, error: 'Seleccioná un grupo muscular válido.' };
      }
      let created!: Musculo;
      commitDb((prev) => {
        const { id, counters } = nextId(prev, 'musculos');
        created = { id, nombre: clean, grupo_muscular_id };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            musculos: [...prev.tables.musculos, created],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb]
  );

  const updateMusculo = useCallback(
    (id: number, nombre: string, grupo_muscular_id: number): ActionResult<Musculo> => {
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre del músculo es obligatorio.' };
      if (!dbRef.current.tables.grupos_musculares.some((g) => g.id === grupo_muscular_id)) {
        return { ok: false, error: 'Seleccioná un grupo muscular válido.' };
      }
      let updated: Musculo | undefined;
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          musculos: prev.tables.musculos.map((m) => {
            if (m.id === id) {
              updated = { ...m, nombre: clean, grupo_muscular_id };
              return updated;
            }
            return m;
          }),
        },
      }));
      if (!updated) return { ok: false, error: 'Músculo no encontrado.' };
      return { ok: true, data: updated };
    },
    [commitDb]
  );

  const deleteMusculo = useCallback(
    (id: number): ActionResult => {
      const links = dbRef.current.tables.musculos_por_ejercicio.filter((l) => l.musculo_id === id);
      if (links.length > 0) {
        const exNames = links
          .map((l) => dbRef.current.tables.ejercicios.find((e) => e.id === l.ejercicio_id)?.nombre)
          .filter((n): n is string => Boolean(n));
        return {
          ok: false,
          error: `No se puede eliminar porque está asignado a ${links.length} ejercicio(s).`,
          details: exNames,
        };
      }
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          musculos: prev.tables.musculos.filter((m) => m.id !== id),
        },
      }));
      return { ok: true };
    },
    [commitDb]
  );

  // --- ADMIN: HERRAMIENTAS ---
  const createHerramienta = useCallback(
    (nombre: string, descripcion: string | null): ActionResult<Herramienta> => {
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre de la herramienta es obligatorio.' };
      const cleanDesc = descripcion?.trim() || null;
      let created!: Herramienta;
      commitDb((prev) => {
        const { id, counters } = nextId(prev, 'herramientas');
        created = { id, nombre: clean, descripcion: cleanDesc };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            herramientas: [...prev.tables.herramientas, created],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb]
  );

  const updateHerramienta = useCallback(
    (id: number, nombre: string, descripcion: string | null): ActionResult<Herramienta> => {
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre de la herramienta es obligatorio.' };
      const cleanDesc = descripcion?.trim() || null;
      let updated: Herramienta | undefined;
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          herramientas: prev.tables.herramientas.map((h) => {
            if (h.id === id) {
              updated = { ...h, nombre: clean, descripcion: cleanDesc };
              return updated;
            }
            return h;
          }),
        },
      }));
      if (!updated) return { ok: false, error: 'Herramienta no encontrada.' };
      return { ok: true, data: updated };
    },
    [commitDb]
  );

  const deleteHerramienta = useCallback(
    (id: number): ActionResult => {
      const links = dbRef.current.tables.herramientas_por_ejercicio.filter(
        (l) => l.herramienta_id === id
      );
      if (links.length > 0) {
        const exNames = links
          .map((l) => dbRef.current.tables.ejercicios.find((e) => e.id === l.ejercicio_id)?.nombre)
          .filter((n): n is string => Boolean(n));
        return {
          ok: false,
          error: `No se puede eliminar porque está en uso en ${links.length} ejercicio(s).`,
          details: exNames,
        };
      }
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          herramientas: prev.tables.herramientas.filter((h) => h.id !== id),
        },
      }));
      return { ok: true };
    },
    [commitDb]
  );

  // --- ADMIN: EJERCICIOS ---
  const createEjercicio = useCallback(
    (payload: EjercicioPayload): ActionResult<Ejercicio> => {
      const clean = payload.nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre del ejercicio es obligatorio.' };
      const uniqueMusclesMap = new Map<number, MusculoRol>();
      for (const item of payload.musculos) {
        uniqueMusclesMap.set(item.musculo_id, item.rol);
      }
      const uniqueToolsMap = new Map<number, EjercicioToolInput>();
      for (const item of payload.herramientas) {
        uniqueToolsMap.set(item.herramienta_id, item);
      }

      let created!: Ejercicio;
      commitDb((prev) => {
        const { id, counters } = nextId(prev, 'ejercicios');
        created = {
          id,
          nombre: clean,
          descripcion: payload.descripcion?.trim() || null,
          tecnica: payload.tecnica?.trim() || null,
          requiere_maquina: payload.requiere_maquina,
        };
        const newMuscleLinks = Array.from(uniqueMusclesMap.entries()).map(
          ([musculo_id, rol]) => ({
            ejercicio_id: id,
            musculo_id,
            rol,
          })
        );
        const newToolLinks = Array.from(uniqueToolsMap.values()).map((t) => ({
          ejercicio_id: id,
          herramienta_id: t.herramienta_id,
          cantidad: t.cantidad,
          angulo: t.angulo,
        }));
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            ejercicios: [...prev.tables.ejercicios, created],
            musculos_por_ejercicio: [...prev.tables.musculos_por_ejercicio, ...newMuscleLinks],
            herramientas_por_ejercicio: [
              ...prev.tables.herramientas_por_ejercicio,
              ...newToolLinks,
            ],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb]
  );

  const updateEjercicio = useCallback(
    (id: number, payload: EjercicioPayload): ActionResult<Ejercicio> => {
      const clean = payload.nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre del ejercicio es obligatorio.' };
      const uniqueMusclesMap = new Map<number, MusculoRol>();
      for (const item of payload.musculos) {
        uniqueMusclesMap.set(item.musculo_id, item.rol);
      }
      const uniqueToolsMap = new Map<number, EjercicioToolInput>();
      for (const item of payload.herramientas) {
        uniqueToolsMap.set(item.herramienta_id, item);
      }

      let updated: Ejercicio | undefined;
      commitDb((prev) => {
        const ejercicios = prev.tables.ejercicios.map((e) => {
          if (e.id === id) {
            updated = {
              id,
              nombre: clean,
              descripcion: payload.descripcion?.trim() || null,
              tecnica: payload.tecnica?.trim() || null,
              requiere_maquina: payload.requiere_maquina,
            };
            return updated;
          }
          return e;
        });

        const musculos_por_ejercicio = [
          ...prev.tables.musculos_por_ejercicio.filter((m) => m.ejercicio_id !== id),
          ...Array.from(uniqueMusclesMap.entries()).map(([musculo_id, rol]) => ({
            ejercicio_id: id,
            musculo_id,
            rol,
          })),
        ];

        const herramientas_por_ejercicio = [
          ...prev.tables.herramientas_por_ejercicio.filter((h) => h.ejercicio_id !== id),
          ...Array.from(uniqueToolsMap.values()).map((t) => ({
            ejercicio_id: id,
            herramienta_id: t.herramienta_id,
            cantidad: t.cantidad,
            angulo: t.angulo,
          })),
        ];

        return {
          ...prev,
          tables: {
            ...prev.tables,
            ejercicios,
            musculos_por_ejercicio,
            herramientas_por_ejercicio,
          },
        };
      });
      if (!updated) return { ok: false, error: 'Ejercicio no encontrado.' };
      return { ok: true, data: updated };
    },
    [commitDb]
  );

  const deleteEjercicio = useCallback(
    (id: number): ActionResult => {
      const routineLinks = dbRef.current.tables.ejercicios_por_rutina.filter(
        (r) => r.ejercicio_id === id
      );
      if (routineLinks.length > 0) {
        const routineNames = Array.from(
          new Set(
            routineLinks
              .map((l) => dbRef.current.tables.rutinas.find((r) => r.id === l.rutina_id)?.nombre)
              .filter((n): n is string => Boolean(n))
          )
        );
        return {
          ok: false,
          error: `No se puede eliminar porque pertenece a ${routineNames.length} rutina(s).`,
          details: routineNames,
        };
      }
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          ejercicios: prev.tables.ejercicios.filter((e) => e.id !== id),
          musculos_por_ejercicio: prev.tables.musculos_por_ejercicio.filter(
            (m) => m.ejercicio_id !== id
          ),
          herramientas_por_ejercicio: prev.tables.herramientas_por_ejercicio.filter(
            (h) => h.ejercicio_id !== id
          ),
        },
      }));
      return { ok: true };
    },
    [commitDb]
  );

  // --- USER: RUTINAS ---
  const createRutina = useCallback(
    (nombre: string, descripcion: string | null): ActionResult<Rutina> => {
      if (!currentUser) return { ok: false, error: 'Sesión no iniciada.' };
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre de la rutina es obligatorio.' };
      let created!: Rutina;
      commitDb((prev) => {
        const { id, counters } = nextId(prev, 'rutinas');
        created = {
          id,
          nombre: clean,
          descripcion: descripcion?.trim() || null,
          usuario_id: currentUser.id,
        };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            rutinas: [...prev.tables.rutinas, created],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb, currentUser]
  );

  const updateRutina = useCallback(
    (id: number, nombre: string, descripcion: string | null): ActionResult<Rutina> => {
      const clean = nombre.trim();
      if (!clean) return { ok: false, error: 'El nombre de la rutina es obligatorio.' };
      let updated: Rutina | undefined;
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          rutinas: prev.tables.rutinas.map((r) => {
            if (r.id === id) {
              updated = { ...r, nombre: clean, descripcion: descripcion?.trim() || null };
              return updated;
            }
            return r;
          }),
        },
      }));
      if (!updated) return { ok: false, error: 'Rutina no encontrada.' };
      return { ok: true, data: updated };
    },
    [commitDb]
  );

  const deleteRutina = useCallback(
    (id: number): ActionResult => {
      const historyCount = dbRef.current.tables.historial_de_rutinas.filter(
        (h) => h.rutina_id === id
      ).length;
      if (historyCount > 0) {
        return {
          ok: false,
          error: `No se puede eliminar porque tiene ${historyCount} sesión(es) en el historial o planificadas.`,
          details: ['Eliminá primero esas sesiones desde Historial si querés borrar esta rutina.'],
        };
      }
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          rutinas: prev.tables.rutinas.filter((r) => r.id !== id),
          ejercicios_por_rutina: prev.tables.ejercicios_por_rutina.filter(
            (e) => e.rutina_id !== id
          ),
        },
      }));
      return { ok: true };
    },
    [commitDb]
  );

  // --- USER: EJERCICIOS POR RUTINA ---
  const addEjercicioARutina = useCallback(
    (
      rutina_id: number,
      ejercicio_id: number,
      objetivo_sets: number | null,
      objetivo_repeticiones: number | null
    ): ActionResult<EjercicioPorRutina> => {
      let created!: EjercicioPorRutina;
      commitDb((prev) => {
        const existing = prev.tables.ejercicios_por_rutina.filter((e) => e.rutina_id === rutina_id);
        const maxOrder = existing.reduce((max, item) => Math.max(max, item.orden ?? 0), 0);
        const { id, counters } = nextId(prev, 'ejercicios_por_rutina');
        created = {
          id,
          rutina_id,
          ejercicio_id,
          objetivo_sets,
          objetivo_repeticiones,
          orden: maxOrder + 1,
        };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            ejercicios_por_rutina: [...prev.tables.ejercicios_por_rutina, created],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb]
  );

  const updateEjercicioPorRutina = useCallback(
    (
      id: number,
      objetivo_sets: number | null,
      objetivo_repeticiones: number | null
    ): ActionResult<EjercicioPorRutina> => {
      let updated: EjercicioPorRutina | undefined;
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          ejercicios_por_rutina: prev.tables.ejercicios_por_rutina.map((item) => {
            if (item.id === id) {
              updated = { ...item, objetivo_sets, objetivo_repeticiones };
              return updated;
            }
            return item;
          }),
        },
      }));
      if (!updated) return { ok: false, error: 'Ejercicio de rutina no encontrado.' };
      return { ok: true, data: updated };
    },
    [commitDb]
  );

  const reorderEjerciciosDeRutina = useCallback(
    (rutina_id: number, orderedIds: number[]) => {
      const orderMap = new Map<number, number>();
      orderedIds.forEach((itemId, index) => {
        orderMap.set(itemId, index + 1);
      });
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          ejercicios_por_rutina: prev.tables.ejercicios_por_rutina.map((item) => {
            if (item.rutina_id === rutina_id && orderMap.has(item.id)) {
              return { ...item, orden: orderMap.get(item.id)! };
            }
            return item;
          }),
        },
      }));
    },
    [commitDb]
  );

  const removeEjercicioDeRutina = useCallback(
    (id: number): ActionResult => {
      const usedInHistory = dbRef.current.tables.ejercicios_realizados.filter(
        (er) => er.ejercicio_de_rutina_id === id
      ).length;
      if (usedInHistory > 0) {
        return {
          ok: false,
          error: `Este ejercicio ya tiene ${usedInHistory} registro(s) en sesiones del historial.`,
          details: ['Para conservar la integridad del historial, no puede quitarse mientras existan registros asociados.'],
        };
      }
      commitDb((prev) => {
        const target = prev.tables.ejercicios_por_rutina.find((e) => e.id === id);
        if (!target) return prev;
        const remaining = prev.tables.ejercicios_por_rutina.filter((e) => e.id !== id);
        const sameRoutine = remaining
          .filter((e) => e.rutina_id === target.rutina_id)
          .sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999));
        const normalizedOrder = new Map<number, number>();
        sameRoutine.forEach((item, idx) => normalizedOrder.set(item.id, idx + 1));

        return {
          ...prev,
          tables: {
            ...prev.tables,
            ejercicios_por_rutina: remaining.map((item) =>
              normalizedOrder.has(item.id)
                ? { ...item, orden: normalizedOrder.get(item.id)! }
                : item
            ),
          },
        };
      });
      return { ok: true };
    },
    [commitDb]
  );

  // --- USER: PLANIFICACION, ENTRENAMIENTO & HISTORIAL ---
  const planificarRutina = useCallback(
    (
      rutina_id: number,
      fecha_planificada: string,
      notas: string | null
    ): ActionResult<HistorialDeRutina> => {
      if (!currentUser) return { ok: false, error: 'Sesión no iniciada.' };
      if (!fecha_planificada) return { ok: false, error: 'Seleccioná una fecha planificada.' };
      let created!: HistorialDeRutina;
      commitDb((prev) => {
        const { id, counters } = nextId(prev, 'historial_de_rutinas');
        created = {
          id,
          rutina_id,
          ejecutada: false,
          fecha_planificada,
          fecha_ejecutada: null,
          notas: notas?.trim() || null,
          usuario_id: currentUser.id,
        };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            historial_de_rutinas: [...prev.tables.historial_de_rutinas, created],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb, currentUser]
  );

  const iniciarRutinaAhora = useCallback(
    (rutina_id: number): ActionResult<HistorialDeRutina> => {
      if (!currentUser) return { ok: false, error: 'Sesión no iniciada.' };
      let created!: HistorialDeRutina;
      commitDb((prev) => {
        const { id, counters } = nextId(prev, 'historial_de_rutinas');
        created = {
          id,
          rutina_id,
          ejecutada: false,
          fecha_planificada: getTodayInputDate(),
          fecha_ejecutada: null,
          notas: null,
          usuario_id: currentUser.id,
        };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            historial_de_rutinas: [...prev.tables.historial_de_rutinas, created],
          },
        };
      });
      return { ok: true, data: created };
    },
    [commitDb, currentUser]
  );

  const upsertEjercicioRealizado = useCallback(
    (
      historial_rutina_id: number,
      ejercicio_de_rutina_id: number,
      payload: EjercicioRealizadoPayload
    ): EjercicioRealizado | null => {
      let saved: EjercicioRealizado | null = null;
      commitDb((prev) => {
        const existing = prev.tables.ejercicios_realizados.find(
          (er) =>
            er.historial_rutina_id === historial_rutina_id &&
            er.ejercicio_de_rutina_id === ejercicio_de_rutina_id
        );
        if (existing) {
          saved = {
            ...existing,
            sets_realizados: payload.sets_realizados,
            repeticiones_alcanzadas_en_ultimo_set: payload.repeticiones_alcanzadas_en_ultimo_set,
            peso_objetivo_kg: payload.peso_objetivo_kg,
            peso_inicial_kg: payload.peso_inicial_kg,
            peso_final_kg: payload.peso_final_kg,
            notas: payload.notas,
          };
          return {
            ...prev,
            tables: {
              ...prev.tables,
              ejercicios_realizados: prev.tables.ejercicios_realizados.map((er) =>
                er.id === existing.id ? saved! : er
              ),
            },
          };
        }
        const { id, counters } = nextId(prev, 'ejercicios_realizados');
        saved = {
          id,
          ejercicio_de_rutina_id,
          historial_rutina_id,
          sets_realizados: payload.sets_realizados,
          repeticiones_alcanzadas_en_ultimo_set: payload.repeticiones_alcanzadas_en_ultimo_set,
          peso_objetivo_kg: payload.peso_objetivo_kg,
          peso_inicial_kg: payload.peso_inicial_kg,
          peso_final_kg: payload.peso_final_kg,
          notas: payload.notas,
        };
        return {
          ...prev,
          counters,
          tables: {
            ...prev.tables,
            ejercicios_realizados: [...prev.tables.ejercicios_realizados, saved],
          },
        };
      });
      return saved;
    },
    [commitDb]
  );

  const updateHistorialMeta = useCallback(
    (historial_id: number, patch: { notas?: string | null; fecha_planificada?: string | null }) => {
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          historial_de_rutinas: prev.tables.historial_de_rutinas.map((h) => {
            if (h.id !== historial_id) return h;
            return {
              ...h,
              notas: patch.notas !== undefined ? patch.notas : h.notas,
              fecha_planificada:
                patch.fecha_planificada !== undefined
                  ? patch.fecha_planificada
                  : h.fecha_planificada,
            };
          }),
        },
      }));
    },
    [commitDb]
  );

  const finalizarEntrenamiento = useCallback(
    (historial_id: number, notas: string | null): ActionResult<HistorialDeRutina> => {
      let updated: HistorialDeRutina | undefined;
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          historial_de_rutinas: prev.tables.historial_de_rutinas.map((h) => {
            if (h.id === historial_id) {
              updated = {
                ...h,
                ejecutada: true,
                fecha_ejecutada: h.fecha_ejecutada ?? new Date().toISOString(),
                notas: notas?.trim() || null,
              };
              return updated;
            }
            return h;
          }),
        },
      }));
      if (!updated) return { ok: false, error: 'Sesión no encontrada.' };
      return { ok: true, data: updated };
    },
    [commitDb]
  );

  const deleteHistorial = useCallback(
    (historial_id: number): ActionResult => {
      commitDb((prev) => ({
        ...prev,
        tables: {
          ...prev.tables,
          historial_de_rutinas: prev.tables.historial_de_rutinas.filter(
            (h) => h.id !== historial_id
          ),
          ejercicios_realizados: prev.tables.ejercicios_realizados.filter(
            (er) => er.historial_rutina_id !== historial_id
          ),
        },
      }));
      return { ok: true };
    },
    [commitDb]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      db: storedDb.tables,
      currentUser,
      theme,
      toasts,
      showToast,
      dismissToast,
      toggleTheme,
      login,
      logout,
      exportBackup,
      importBackup,
      createGrupoMuscular,
      updateGrupoMuscular,
      deleteGrupoMuscular,
      createMusculo,
      updateMusculo,
      deleteMusculo,
      createHerramienta,
      updateHerramienta,
      deleteHerramienta,
      createEjercicio,
      updateEjercicio,
      deleteEjercicio,
      createRutina,
      updateRutina,
      deleteRutina,
      addEjercicioARutina,
      updateEjercicioPorRutina,
      reorderEjerciciosDeRutina,
      removeEjercicioDeRutina,
      planificarRutina,
      iniciarRutinaAhora,
      upsertEjercicioRealizado,
      updateHistorialMeta,
      finalizarEntrenamiento,
      deleteHistorial,
    }),
    [
      storedDb.tables,
      currentUser,
      theme,
      toasts,
      showToast,
      dismissToast,
      toggleTheme,
      login,
      logout,
      exportBackup,
      importBackup,
      createGrupoMuscular,
      updateGrupoMuscular,
      deleteGrupoMuscular,
      createMusculo,
      updateMusculo,
      deleteMusculo,
      createHerramienta,
      updateHerramienta,
      deleteHerramienta,
      createEjercicio,
      updateEjercicio,
      deleteEjercicio,
      createRutina,
      updateRutina,
      deleteRutina,
      addEjercicioARutina,
      updateEjercicioPorRutina,
      reorderEjerciciosDeRutina,
      removeEjercicioDeRutina,
      planificarRutina,
      iniciarRutinaAhora,
      upsertEjercicioRealizado,
      updateHistorialMeta,
      finalizarEntrenamiento,
      deleteHistorial,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
