import React, { useMemo, useState } from 'react';
import {
  Play,
  CalendarClock,
  CheckCircle2,
  Trash2,
  Pencil,
  ChevronDown,
  ChevronUp,
  CalendarPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../lib/router';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { formatDateOnly, formatDateTime, getTodayInputDate } from '../../lib/format';
import type { HistorialDeRutina } from '../../types/database';

export const HistorialView: React.FC = () => {
  const {
    db,
    currentUser,
    planificarRutina,
    updateHistorialMeta,
    deleteHistorial,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'planificadas' | 'completadas'>('planificadas');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<HistorialDeRutina | null>(null);

  // Plan new modal
  const [planOpen, setPlanOpen] = useState(false);
  const [planRutinaId, setPlanRutinaId] = useState<string>('');
  const [planFecha, setPlanFecha] = useState(getTodayInputDate());
  const [planNotas, setPlanNotas] = useState('');

  // Edit planned modal
  const [editingPlan, setEditingPlan] = useState<HistorialDeRutina | null>(null);
  const [editPlanFecha, setEditPlanFecha] = useState('');
  const [editPlanNotas, setEditPlanNotas] = useState('');

  const userRoutines = useMemo(() => {
    if (!currentUser) return [];
    return db.rutinas
      .filter((r) => r.usuario_id === currentUser.id)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [db.rutinas, currentUser]);

  const routineMap = useMemo(
    () => new Map(db.rutinas.map((r) => [r.id, r])),
    [db.rutinas]
  );

  const exerciseMap = useMemo(
    () => new Map(db.ejercicios.map((e) => [e.id, e])),
    [db.ejercicios]
  );

  const routineExerciseMap = useMemo(
    () => new Map(db.ejercicios_por_rutina.map((e) => [e.id, e])),
    [db.ejercicios_por_rutina]
  );

  const { planificadas, completadas } = useMemo(() => {
    if (!currentUser) return { planificadas: [], completadas: [] };
    const own = db.historial_de_rutinas.filter((h) => h.usuario_id === currentUser.id);
    const plan = own
      .filter((h) => !h.ejecutada)
      .sort((a, b) => (a.fecha_planificada ?? '9999').localeCompare(b.fecha_planificada ?? '9999'));
    const comp = own
      .filter((h) => h.ejecutada)
      .sort((a, b) => (b.fecha_ejecutada ?? '').localeCompare(a.fecha_ejecutada ?? ''));
    return { planificadas: plan, completadas: comp };
  }, [db.historial_de_rutinas, currentUser]);

  const openPlanNew = () => {
    setPlanRutinaId(userRoutines[0] ? String(userRoutines[0].id) : '');
    setPlanFecha(getTodayInputDate());
    setPlanNotas('');
    setPlanOpen(true);
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const rId = Number(planRutinaId);
    if (!rId) return;
    const res = planificarRutina(rId, planFecha, planNotas);
    if (!res.ok) {
      showToast(res.error ?? 'Error al planificar.', 'error');
      return;
    }
    showToast('Sesión planificada.');
    setPlanOpen(false);
    setTab('planificadas');
  };

  const openEditPlan = (item: HistorialDeRutina) => {
    setEditingPlan(item);
    setEditPlanFecha(item.fecha_planificada ?? getTodayInputDate());
    setEditPlanNotas(item.notas ?? '');
  };

  const handleSavePlanEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    updateHistorialMeta(editingPlan.id, {
      fecha_planificada: editPlanFecha || null,
      notas: editPlanNotas.trim() || null,
    });
    showToast('Planificación actualizada.');
    setEditingPlan(null);
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    deleteHistorial(deleting.id);
    showToast('Sesión eliminada del historial.');
    setDeleting(null);
  };

  const getLogsForSession = (historialId: number) => {
    return db.ejercicios_realizados
      .filter((er) => er.historial_rutina_id === historialId)
      .sort((a, b) => {
        const orderA = routineExerciseMap.get(a.ejercicio_de_rutina_id)?.orden ?? 999;
        const orderB = routineExerciseMap.get(b.ejercicio_de_rutina_id)?.orden ?? 999;
        return orderA - orderB;
      });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Historial y Planificadas
          </h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Gestioná tus próximas sesiones programadas y revisá tus entrenamientos completados.
          </p>
        </div>

        {userRoutines.length > 0 && (
          <button
            type="button"
            onClick={openPlanNew}
            className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Planificar sesión</span>
          </button>
        )}
      </div>

      {/* Segmented control */}
      <div
        role="tablist"
        aria-label="Tipo de sesiones"
        className="inline-flex p-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] w-full sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'planificadas'}
          onClick={() => setTab('planificadas')}
          className={`flex-1 sm:flex-none min-h-[40px] px-4 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            tab === 'planificadas'
              ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
              : 'text-[var(--muted)] hover:text-[var(--foreground)]'
          }`}
        >
          <span>Planificadas</span>
          <span className="font-mono-num text-xs opacity-85">{planificadas.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'completadas'}
          onClick={() => setTab('completadas')}
          className={`flex-1 sm:flex-none min-h-[40px] px-4 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            tab === 'completadas'
              ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
              : 'text-[var(--muted)] hover:text-[var(--foreground)]'
          }`}
        >
          <span>Completadas</span>
          <span className="font-mono-num text-xs opacity-85">{completadas.length}</span>
        </button>
      </div>

      {/* Planned Tab */}
      {tab === 'planificadas' && (
        <>
          {planificadas.length === 0 ? (
            <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
              <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
                <CalendarClock className="w-5 h-5 text-[var(--muted)]" />
              </div>
              <h2 className="font-display text-base font-bold">No hay sesiones planificadas</h2>
              <p className="text-sm text-[var(--muted)] mt-1 max-w-sm">
                Programá tus próximos días de entrenamiento para tener tu semana lista y comenzar con un toque.
              </p>
              {userRoutines.length > 0 && (
                <button
                  type="button"
                  onClick={openPlanNew}
                  className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Planificar primera sesión</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {planificadas.map((item) => {
                const rutina = routineMap.get(item.rutina_id);
                const partialLogs = getLogsForSession(item.id).length;
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--warning)]">
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>Planificada · {formatDateOnly(item.fecha_planificada)}</span>
                          </span>
                          <h2 className="font-display text-lg font-bold mt-1">
                            {rutina?.nombre ?? `Rutina #${item.rutina_id}`}
                          </h2>
                        </div>

                        <div className="flex items-center -mr-2 -mt-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPlan(item)}
                            aria-label="Reprogramar o editar notas"
                            className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(item)}
                            aria-label="Eliminar sesión planificada"
                            className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {item.notas && (
                        <p className="text-sm text-[var(--muted)] leading-relaxed">{item.notas}</p>
                      )}

                      {partialLogs > 0 && (
                        <p className="text-xs text-[var(--accent)] font-mono-num">
                          En progreso · {partialLogs} ejercicio(s) ya registrados
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => navigate(`/entrenar/${item.id}`)}
                        className="w-full min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>{partialLogs > 0 ? 'Continuar sesión' : 'Iniciar sesión'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Completed Tab */}
      {tab === 'completadas' && (
        <>
          {completadas.length === 0 ? (
            <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
              <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
                <CheckCircle2 className="w-5 h-5 text-[var(--muted)]" />
              </div>
              <h2 className="font-display text-base font-bold">Sin entrenamientos completados</h2>
              <p className="text-sm text-[var(--muted)] mt-1 max-w-sm">
                Cuando finalices una rutina, aparecerá aquí con el detalle completo de series, repeticiones y pesos.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {completadas.map((item) => {
                const rutina = routineMap.get(item.rutina_id);
                const logs = getLogsForSession(item.id);
                const isExpanded = expandedId === item.id;

                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                  >
                    <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="flex-1 text-left min-w-0"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--success)]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Completada · {formatDateTime(item.fecha_ejecutada)}</span>
                        </span>
                        <h2 className="font-display text-lg font-bold mt-1">
                          {rutina?.nombre ?? `Rutina #${item.rutina_id}`}
                        </h2>
                        <p className="text-xs text-[var(--muted)] mt-0.5 font-mono-num">
                          {logs.length} {logs.length === 1 ? 'ejercicio registrado' : 'ejercicios registrados'}
                          {item.fecha_planificada && (
                            <span className="font-sans">
                              {' '}
                              · Planificada: {formatDateOnly(item.fecha_planificada)}
                            </span>
                          )}
                        </p>
                        {item.notas && (
                          <p className="text-sm text-[var(--muted)] mt-2 line-clamp-2">
                            {item.notas}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(`/entrenar/${item.id}`)}
                          aria-label="Editar registros de la sesión"
                          title="Editar sesión"
                          className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(item)}
                          aria-label="Eliminar del historial"
                          title="Eliminar sesión"
                          className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          aria-label={isExpanded ? 'Ocultar detalle' : 'Ver detalle'}
                          className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5" />
                          ) : (
                            <ChevronDown className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-[var(--border)] bg-[var(--surface-elevated)]/30 px-4 sm:px-5 py-4 space-y-3">
                        {logs.length === 0 ? (
                          <p className="text-xs text-[var(--muted)]">
                            No se cargaron datos numéricos por ejercicio en esta sesión.
                          </p>
                        ) : (
                          <div className="divide-y divide-[var(--border)]">
                            {logs.map((log) => {
                              const epr = routineExerciseMap.get(log.ejercicio_de_rutina_id);
                              const ex = epr ? exerciseMap.get(epr.ejercicio_id) : undefined;
                              return (
                                <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                                  <p className="text-sm font-semibold text-[var(--foreground)]">
                                    {ex?.nombre ?? `Ejercicio #${log.ejercicio_de_rutina_id}`}
                                  </p>
                                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)] font-mono-num">
                                    <span>Series: {log.sets_realizados ?? '—'}</span>
                                    <span>
                                      Último set: {log.repeticiones_alcanzadas_en_ultimo_set ?? '—'}{' '}
                                      reps
                                    </span>
                                    <span>Obj: {log.peso_objetivo_kg ?? '—'} kg</span>
                                    <span>Ini: {log.peso_inicial_kg ?? '—'} kg</span>
                                    <span>Fin: {log.peso_final_kg ?? '—'} kg</span>
                                  </div>
                                  {log.notas && (
                                    <p className="text-xs text-[var(--muted)] italic">
                                      "{log.notas}"
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Plan New Session Modal */}
      <Modal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Planificar sesión"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="hist-plan-rutina" className="block text-sm font-medium">
              Rutina *
            </label>
            <select
              id="hist-plan-rutina"
              required
              value={planRutinaId}
              onChange={(e) => setPlanRutinaId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
            >
              {userRoutines.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="hist-plan-fecha" className="block text-sm font-medium">
              Fecha planificada *
            </label>
            <input
              id="hist-plan-fecha"
              type="date"
              required
              value={planFecha}
              onChange={(e) => setPlanFecha(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="hist-plan-notas" className="block text-sm font-medium">
              Notas <span className="text-[var(--muted)] font-normal">(opcional)</span>
            </label>
            <textarea
              id="hist-plan-notas"
              rows={2}
              value={planNotas}
              onChange={(e) => setPlanNotas(e.target.value)}
              placeholder="Objetivos puntuales para este día..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanOpen(false)}
              className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-elevated)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold"
            >
              Guardar planificación
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Planned Session Modal */}
      <Modal
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title="Editar sesión planificada"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSavePlanEdit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="edit-plan-fecha" className="block text-sm font-medium">
              Fecha planificada *
            </label>
            <input
              id="edit-plan-fecha"
              type="date"
              required
              value={editPlanFecha}
              onChange={(e) => setEditPlanFecha(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-plan-notas" className="block text-sm font-medium">
              Notas <span className="text-[var(--muted)] font-normal">(opcional)</span>
            </label>
            <textarea
              id="edit-plan-notas"
              rows={2}
              value={editPlanNotas}
              onChange={(e) => setEditPlanNotas(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingPlan(null)}
              className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-elevated)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar sesión"
        message="¿Seguro que querés eliminar esta sesión y todos sus ejercicios registrados? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        danger
      />
    </div>
  );
};
