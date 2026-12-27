import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Info,
  CheckCircle2,
  Wrench,
  Check,
  Calendar,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../lib/router';
import {
  ExerciseInfoSheet,
  type ExerciseInfoPayload,
} from '../../components/workout/ExerciseInfoSheet';
import {
  formatDateOnly,
  formatDateTime,
  formatToolLabel,
  parseNullableFloat,
  parseNullableInt,
} from '../../lib/format';
import type { EjercicioRealizado } from '../../types/database';

interface EntrenamientoActivoViewProps {
  historialId: number;
}

interface ExerciseDraft {
  sets: string;
  repsUltimoSet: string;
  pesoObjetivo: string;
  pesoInicial: string;
  pesoFinal: string;
  notas: string;
}

function recordToDraft(rec?: EjercicioRealizado): ExerciseDraft {
  return {
    sets: rec?.sets_realizados != null ? String(rec.sets_realizados) : '',
    repsUltimoSet:
      rec?.repeticiones_alcanzadas_en_ultimo_set != null
        ? String(rec.repeticiones_alcanzadas_en_ultimo_set)
        : '',
    pesoObjetivo: rec?.peso_objetivo_kg != null ? String(rec.peso_objetivo_kg) : '',
    pesoInicial: rec?.peso_inicial_kg != null ? String(rec.peso_inicial_kg) : '',
    pesoFinal: rec?.peso_final_kg != null ? String(rec.peso_final_kg) : '',
    notas: rec?.notas ?? '',
  };
}

export const EntrenamientoActivoView: React.FC<EntrenamientoActivoViewProps> = ({
  historialId,
}) => {
  const {
    db,
    currentUser,
    upsertEjercicioRealizado,
    updateHistorialMeta,
    finalizarEntrenamiento,
    showToast,
  } = useApp();

  const [infoSheet, setInfoSheet] = useState<ExerciseInfoPayload | null>(null);
  const [drafts, setDrafts] = useState<Record<number, ExerciseDraft>>({});
  const [sessionNotas, setSessionNotas] = useState('');

  const historial = useMemo(
    () =>
      db.historial_de_rutinas.find(
        (h) => h.id === historialId && h.usuario_id === currentUser?.id
      ) ?? null,
    [db.historial_de_rutinas, historialId, currentUser]
  );

  const rutina = useMemo(
    () => (historial ? db.rutinas.find((r) => r.id === historial.rutina_id) ?? null : null),
    [db.rutinas, historial]
  );

  const routineExercises = useMemo(() => {
    if (!rutina) return [];
    return db.ejercicios_por_rutina
      .filter((e) => e.rutina_id === rutina.id)
      .sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999) || a.id - b.id);
  }, [db.ejercicios_por_rutina, rutina]);

  const exerciseMap = useMemo(
    () => new Map(db.ejercicios.map((e) => [e.id, e])),
    [db.ejercicios]
  );

  const toolMap = useMemo(
    () => new Map(db.herramientas.map((h) => [h.id, h])),
    [db.herramientas]
  );

  const muscleMap = useMemo(
    () => new Map(db.musculos.map((m) => [m.id, m.nombre])),
    [db.musculos]
  );

  // Previous completed log per ejercicio_de_rutina_id for reference
  const previousLogMap = useMemo(() => {
    const map = new Map<number, EjercicioRealizado>();
    if (!historial) return map;
    const completedIds = new Set(
      db.historial_de_rutinas
        .filter((h) => h.id !== historial.id && h.ejecutada && h.rutina_id === historial.rutina_id)
        .sort((a, b) => (b.fecha_ejecutada ?? '').localeCompare(a.fecha_ejecutada ?? ''))
        .map((h) => h.id)
    );
    const orderedIds = Array.from(completedIds);
    for (const hId of orderedIds) {
      const logs = db.ejercicios_realizados.filter((er) => er.historial_rutina_id === hId);
      for (const log of logs) {
        if (!map.has(log.ejercicio_de_rutina_id)) {
          map.set(log.ejercicio_de_rutina_id, log);
        }
      }
    }
    return map;
  }, [db.ejercicios_realizados, db.historial_de_rutinas, historial]);

  // Initialize local input drafts from stored records on historialId change
  useEffect(() => {
    if (!historial) return;
    setSessionNotas(historial.notas ?? '');
    const initialDrafts: Record<number, ExerciseDraft> = {};
    for (const row of routineExercises) {
      const existing = db.ejercicios_realizados.find(
        (er) =>
          er.historial_rutina_id === historial.id && er.ejercicio_de_rutina_id === row.id
      );
      initialDrafts[row.id] = recordToDraft(existing);
    }
    setDrafts(initialDrafts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historial?.id]);

  if (!historial || !rutina) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/rutinas')}
          className="min-h-[44px] px-3 -ml-3 rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a Mis Rutinas</span>
        </button>
        <div className="p-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center text-sm text-[var(--muted)]">
          No se encontró la sesión solicitada.
        </div>
      </div>
    );
  }

  const updateField = (
    ejercicioDeRutinaId: number,
    field: keyof ExerciseDraft,
    value: string
  ) => {
    const current = drafts[ejercicioDeRutinaId] ?? recordToDraft();
    const updated: ExerciseDraft = { ...current, [field]: value };
    setDrafts((prev) => ({ ...prev, [ejercicioDeRutinaId]: updated }));

    upsertEjercicioRealizado(historial.id, ejercicioDeRutinaId, {
      sets_realizados: parseNullableInt(updated.sets),
      repeticiones_alcanzadas_en_ultimo_set: parseNullableInt(updated.repsUltimoSet),
      peso_objetivo_kg: parseNullableFloat(updated.pesoObjetivo),
      peso_inicial_kg: parseNullableFloat(updated.pesoInicial),
      peso_final_kg: parseNullableFloat(updated.pesoFinal),
      notas: updated.notas.trim() || null,
    });
  };

  const handleSessionNotasChange = (val: string) => {
    setSessionNotas(val);
    updateHistorialMeta(historial.id, { notas: val.trim() || null });
  };

  const handleFinish = () => {
    const res = finalizarEntrenamiento(historial.id, sessionNotas);
    if (!res.ok) {
      showToast(res.error ?? 'Error al finalizar la sesión.', 'error');
      return;
    }
    showToast(
      historial.ejecutada ? 'Cambios guardados en el historial.' : 'Entrenamiento finalizado y guardado.'
    );
    navigate('/historial');
  };

  const loggedCount = routineExercises.filter((row) => {
    const d = drafts[row.id];
    if (!d) return false;
    return Boolean(
      d.sets || d.repsUltimoSet || d.pesoObjetivo || d.pesoInicial || d.pesoFinal || d.notas.trim()
    );
  }).length;

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => navigate(historial.ejecutada ? '/historial' : '/rutinas')}
          className="min-h-[40px] px-2.5 -ml-2.5 rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{historial.ejecutada ? 'Volver al Historial' : 'Volver a Mis Rutinas'}</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium">
              {historial.ejecutada ? (
                <span className="inline-flex items-center gap-1 text-[var(--success)]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completada · {formatDateTime(historial.fecha_ejecutada)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[var(--warning)]">
                  <Calendar className="w-3.5 h-3.5" />
                  En curso
                  {historial.fecha_planificada
                    ? ` · Planificada ${formatDateOnly(historial.fecha_planificada)}`
                    : ''}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight mt-0.5">
              {rutina.nombre}
            </h1>
          </div>

          <p className="text-xs text-[var(--muted)] font-mono-num">
            {loggedCount}/{routineExercises.length} ejercicios con datos · Guardado automático
          </p>
        </div>
      </div>

      {/* Exercises in exact order */}
      {routineExercises.length === 0 ? (
        <div className="p-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-3">
          <p className="text-sm text-[var(--muted)]">
            Esta rutina no tiene ejercicios configurados todavía.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/rutinas/${rutina.id}`)}
            className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-sm font-semibold"
          >
            Configurar ejercicios
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {routineExercises.map((row, idx) => {
            const exercise = exerciseMap.get(row.ejercicio_id);
            const draft = drafts[row.id] ?? recordToDraft();
            const prevLog = previousLogMap.get(row.id);

            const toolsForEx = db.herramientas_por_ejercicio
              .filter((h) => h.ejercicio_id === row.ejercicio_id)
              .map((link) => {
                const tool = toolMap.get(link.herramienta_id);
                if (!tool) return null;
                return { tool, cantidad: link.cantidad, angulo: link.angulo };
              })
              .filter(
                (
                  item
                ): item is {
                  tool: NonNullable<ReturnType<typeof toolMap.get>>;
                  cantidad: number | null;
                  angulo: number | null;
                } => Boolean(item)
              );

            const hasLogged = Boolean(
              draft.sets ||
                draft.repsUltimoSet ||
                draft.pesoObjetivo ||
                draft.pesoInicial ||
                draft.pesoFinal ||
                draft.notas.trim()
            );

            const muscleLinks = db.musculos_por_ejercicio.filter(
              (m) => m.ejercicio_id === row.ejercicio_id
            );
            const primaryMuscles = muscleLinks
              .filter((m) => m.rol === 'principal')
              .map((m) => muscleMap.get(m.musculo_id))
              .filter((n): n is string => Boolean(n));
            const secondaryMuscles = muscleLinks
              .filter((m) => m.rol === 'secundario')
              .map((m) => muscleMap.get(m.musculo_id))
              .filter((n): n is string => Boolean(n));

            const hasInfoContent =
              primaryMuscles.length > 0 ||
              secondaryMuscles.length > 0 ||
              Boolean(exercise?.descripcion?.trim()) ||
              Boolean(exercise?.tecnica?.trim()) ||
              toolsForEx.some((t) => Boolean(t.tool.descripcion?.trim()));

            return (
              <section
                key={row.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
              >
                {/* Exercise header */}
                <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-7 h-7 mt-0.5 rounded-md bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-mono-num font-semibold flex items-center justify-center shrink-0">
                      {row.orden ?? idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-base font-bold leading-snug text-[var(--foreground)]">
                          {exercise?.nombre ?? `Ejercicio #${row.ejercicio_id}`}
                        </h2>
                        {hasLogged && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--success)]"
                            title="Guardado automáticamente"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span className="sr-only sm:not-sr-only">Guardado</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[var(--muted)] font-mono-num mt-0.5">
                        Objetivo: {row.objetivo_sets ?? '—'} series ×{' '}
                        {row.objetivo_repeticiones ?? '—'} reps
                        {prevLog && (
                          <span className="font-sans">
                            {' '}
                            · Anterior:{' '}
                            <span className="font-mono-num">
                              {prevLog.sets_realizados ?? '—'}s /{' '}
                              {prevLog.peso_final_kg ?? prevLog.peso_objetivo_kg ?? '—'} kg
                            </span>
                          </span>
                        )}
                      </p>

                      {/* Interactive tools triggers */}
                      {toolsForEx.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          {toolsForEx.map((item) => (
                            <button
                              key={item.tool.id}
                              type="button"
                              onClick={() => {
                                if (!exercise) return;
                                setInfoSheet({
                                  exercise,
                                  primaryMuscles,
                                  secondaryMuscles,
                                  focusedTool: item,
                                  allTools: toolsForEx,
                                });
                              }}
                              className="min-h-[34px] px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)]/60 hover:border-[var(--accent)] text-xs font-mono-num text-[var(--foreground)] inline-flex items-center gap-1.5 transition-colors"
                              title="Tocar para ver descripción y técnica"
                            >
                              <Wrench className="w-3 h-3 text-[var(--accent)] shrink-0" />
                              <span>
                                {formatToolLabel(item.tool.nombre, item.cantidad, item.angulo)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {exercise && (
                    <button
                      type="button"
                      onClick={() =>
                        setInfoSheet({
                          exercise,
                          primaryMuscles,
                          secondaryMuscles,
                          focusedTool: null,
                          allTools: toolsForEx,
                        })
                      }
                      aria-label={`Ver descripción y técnica de ${exercise.nombre}`}
                      title="Descripción y técnica"
                      className={`min-w-[44px] min-h-[44px] -mr-1.5 -mt-1 flex items-center justify-center rounded-lg transition-colors shrink-0 ${
                        hasInfoContent
                          ? 'text-[var(--accent)] hover:bg-[var(--accent-soft)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-elevated)]'
                      }`}
                    >
                      <Info className="w-5 h-5" />
                    </button>
                  )}
                </div>

                {/* Logging inputs */}
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div className="space-y-1">
                      <label
                        htmlFor={`sets-${row.id}`}
                        className="block text-[11px] font-medium text-[var(--muted)]"
                      >
                        Series hechas
                      </label>
                      <input
                        id={`sets-${row.id}`}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        placeholder={row.objetivo_sets != null ? String(row.objetivo_sets) : '0'}
                        value={draft.sets}
                        onChange={(e) => updateField(row.id, 'sets', e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`reps-${row.id}`}
                        className="block text-[11px] font-medium text-[var(--muted)]"
                      >
                        Reps último set
                      </label>
                      <input
                        id={`reps-${row.id}`}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        placeholder={
                          row.objetivo_repeticiones != null
                            ? String(row.objetivo_repeticiones)
                            : '0'
                        }
                        value={draft.repsUltimoSet}
                        onChange={(e) => updateField(row.id, 'repsUltimoSet', e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`pobj-${row.id}`}
                        className="block text-[11px] font-medium text-[var(--muted)]"
                      >
                        Peso objetivo (kg)
                      </label>
                      <input
                        id={`pobj-${row.id}`}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        placeholder="0.0"
                        value={draft.pesoObjetivo}
                        onChange={(e) => updateField(row.id, 'pesoObjetivo', e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`pini-${row.id}`}
                        className="block text-[11px] font-medium text-[var(--muted)]"
                      >
                        Peso inicial (kg)
                      </label>
                      <input
                        id={`pini-${row.id}`}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        placeholder="0.0"
                        value={draft.pesoInicial}
                        onChange={(e) => updateField(row.id, 'pesoInicial', e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1 col-span-2 sm:col-span-1">
                      <label
                        htmlFor={`pfin-${row.id}`}
                        className="block text-[11px] font-medium text-[var(--muted)]"
                      >
                        Peso final (kg)
                      </label>
                      <input
                        id={`pfin-${row.id}`}
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        placeholder="0.0"
                        value={draft.pesoFinal}
                        onChange={(e) => updateField(row.id, 'pesoFinal', e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      aria-label={`Notas para ${exercise?.nombre ?? 'ejercicio'}`}
                      placeholder="Notas del ejercicio (sensaciones, RIR, ajuste de asiento)..."
                      value={draft.notas}
                      onChange={(e) => updateField(row.id, 'notas', e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Session notes & finish action */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="sesion-notas" className="block text-sm font-semibold">
            Notas generales de la sesión
          </label>
          <textarea
            id="sesion-notas"
            rows={2}
            value={sessionNotas}
            onChange={(e) => handleSessionNotasChange(e.target.value)}
            placeholder="Nivel de energía, fatiga o recordatorios para la próxima sesión..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none resize-y"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[var(--muted)]">
            Todos los campos se guardan automáticamente en tu dispositivo.
          </p>
          <button
            type="button"
            onClick={handleFinish}
            className="min-h-[48px] px-6 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {historial.ejecutada ? 'Guardar y volver al historial' : 'Finalizar entrenamiento'}
            </span>
          </button>
        </div>
      </div>

      <ExerciseInfoSheet data={infoSheet} onClose={() => setInfoSheet(null)} />
    </div>
  );
};
