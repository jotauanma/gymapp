import React, { useMemo, useState } from 'react';
import {
  Plus,
  Play,
  CalendarPlus,
  ListOrdered,
  Pencil,
  Trash2,
  ClipboardList,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { navigate } from '../../lib/router';
import { formatDateTime, getTodayInputDate } from '../../lib/format';
import type { Rutina } from '../../types/database';

export const RutinasView: React.FC = () => {
  const {
    db,
    currentUser,
    createRutina,
    updateRutina,
    deleteRutina,
    iniciarRutinaAhora,
    planificarRutina,
    showToast,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Rutina | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [planningRoutine, setPlanningRoutine] = useState<Rutina | null>(null);
  const [planFecha, setPlanFecha] = useState(getTodayInputDate());
  const [planNotas, setPlanNotas] = useState('');

  const [deleting, setDeleting] = useState<Rutina | null>(null);
  const [deleteBlock, setDeleteBlock] = useState<{ title: string; details?: string[] } | null>(null);

  const userRoutines = useMemo(() => {
    if (!currentUser) return [];
    return db.rutinas
      .filter((r) => r.usuario_id === currentUser.id)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [db.rutinas, currentUser]);

  const routineStats = useMemo(() => {
    const map = new Map<number, { exerciseCount: number; lastExecuted: string | null }>();
    for (const r of userRoutines) {
      const exerciseCount = db.ejercicios_por_rutina.filter((e) => e.rutina_id === r.id).length;
      const executed = db.historial_de_rutinas
        .filter((h) => h.rutina_id === r.id && h.ejecutada && h.fecha_ejecutada)
        .sort((a, b) => (b.fecha_ejecutada ?? '').localeCompare(a.fecha_ejecutada ?? ''));
      map.set(r.id, {
        exerciseCount,
        lastExecuted: executed[0]?.fecha_ejecutada ?? null,
      });
    }
    return map;
  }, [db.ejercicios_por_rutina, db.historial_de_rutinas, userRoutines]);

  const openCreate = () => {
    setEditing(null);
    setNombre('');
    setDescripcion('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (rutina: Rutina) => {
    setEditing(rutina);
    setNombre(rutina.nombre);
    setDescripcion(rutina.descripcion ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = editing
      ? updateRutina(editing.id, nombre, descripcion)
      : createRutina(nombre, descripcion);
    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Error al guardar la rutina.');
      return;
    }
    setModalOpen(false);
    if (!editing) {
      showToast('Rutina creada. Ahora agregá ejercicios.');
      navigate(`/rutinas/${res.data.id}`);
    } else {
      showToast('Rutina actualizada.');
    }
  };

  const handleStartNow = (rutina: Rutina) => {
    const stats = routineStats.get(rutina.id);
    if (!stats || stats.exerciseCount === 0) {
      showToast('Agregá al menos un ejercicio antes de iniciar la rutina.', 'info');
      navigate(`/rutinas/${rutina.id}`);
      return;
    }
    const res = iniciarRutinaAhora(rutina.id);
    if (!res.ok || !res.data) {
      showToast(res.error ?? 'No se pudo iniciar la sesión.', 'error');
      return;
    }
    navigate(`/entrenar/${res.data.id}`);
  };

  const openPlanModal = (rutina: Rutina) => {
    setPlanningRoutine(rutina);
    setPlanFecha(getTodayInputDate());
    setPlanNotas('');
  };

  const handleConfirmPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planningRoutine) return;
    const res = planificarRutina(planningRoutine.id, planFecha, planNotas);
    if (!res.ok) {
      showToast(res.error ?? 'Error al planificar.', 'error');
      return;
    }
    showToast('Sesión planificada en tu historial.');
    setPlanningRoutine(null);
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    const res = deleteRutina(deleting.id);
    if (!res.ok) {
      setDeleteBlock({ title: res.error ?? 'No se puede eliminar.', details: res.details });
      return;
    }
    showToast('Rutina eliminada.');
    setDeleting(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Mis Rutinas</h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Armá tus rutinas, definí objetivos y entrená o planificá tus sesiones.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva rutina</span>
        </button>
      </div>

      {userRoutines.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
            <ClipboardList className="w-5 h-5 text-[var(--muted)]" />
          </div>
          <h2 className="font-display text-base font-bold">Todavía no tenés rutinas</h2>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-md">
            Creá tu primera rutina para organizar ejercicios con series, repeticiones y orden personalizado.
            {db.ejercicios.length === 0 &&
              ' Recordá que el catálogo de ejercicios inicia vacío: el administrador puede cargarlos o podés importar un respaldo JSON.'}
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Crear primera rutina</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {userRoutines.map((rutina) => {
            const stats = routineStats.get(rutina.id) ?? {
              exerciseCount: 0,
              lastExecuted: null,
            };
            return (
              <article
                key={rutina.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-bold leading-snug text-[var(--foreground)]">
                      {rutina.nombre}
                    </h2>
                    <div className="flex items-center -mr-2 -mt-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(rutina)}
                        aria-label={`Editar ${rutina.nombre}`}
                        className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleting(rutina);
                          setDeleteBlock(null);
                        }}
                        aria-label={`Eliminar ${rutina.nombre}`}
                        className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {rutina.descripcion && (
                    <p className="text-sm text-[var(--muted)] line-clamp-2">{rutina.descripcion}</p>
                  )}

                  <p className="text-xs text-[var(--muted)] pt-1">
                    <span className="font-mono-num text-[var(--foreground)] font-medium">
                      {stats.exerciseCount}
                    </span>{' '}
                    {stats.exerciseCount === 1 ? 'ejercicio' : 'ejercicios'}
                    {stats.lastExecuted ? (
                      <>
                        {' '}
                        · Última sesión:{' '}
                        <span className="font-mono-num">{formatDateTime(stats.lastExecuted)}</span>
                      </>
                    ) : (
                      ' · Sin sesiones completadas'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => handleStartNow(rutina)}
                    className="flex-1 min-w-[130px] min-h-[44px] px-3.5 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Iniciar ahora</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openPlanModal(rutina)}
                    className="min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-elevated)] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CalendarPlus className="w-4 h-4 text-[var(--muted)]" />
                    <span>Planificar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/rutinas/${rutina.id}`)}
                    className="min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-elevated)] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ListOrdered className="w-4 h-4 text-[var(--muted)]" />
                    <span>Ejercicios</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Routine Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar rutina' : 'Nueva rutina'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveRoutine} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="rutina-nombre" className="block text-sm font-medium">
              Nombre *
            </label>
            <input
              id="rutina-nombre"
              type="text"
              autoFocus
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Torso A, Pierna Fuerza, Push"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rutina-desc" className="block text-sm font-medium">
              Descripción <span className="text-[var(--muted)] font-normal">(opcional)</span>
            </label>
            <textarea
              id="rutina-desc"
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Enfoque, frecuencia semanal o notas generales..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none resize-y"
            />
          </div>

          {formError && <p className="text-xs text-[var(--danger)] font-medium">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-elevated)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold"
            >
              {editing ? 'Guardar cambios' : 'Crear y agregar ejercicios'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Plan Session Modal */}
      <Modal
        open={Boolean(planningRoutine)}
        onClose={() => setPlanningRoutine(null)}
        title="Planificar sesión"
        subtitle={planningRoutine?.nombre}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleConfirmPlan} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="plan-fecha" className="block text-sm font-medium">
              Fecha planificada *
            </label>
            <input
              id="plan-fecha"
              type="date"
              required
              value={planFecha}
              onChange={(e) => setPlanFecha(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plan-notas" className="block text-sm font-medium">
              Notas previas <span className="text-[var(--muted)] font-normal">(opcional)</span>
            </label>
            <textarea
              id="plan-notas"
              rows={2}
              value={planNotas}
              onChange={(e) => setPlanNotas(e.target.value)}
              placeholder="Ej. Subir 2.5 kg en press banca..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanningRoutine(null)}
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

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => {
          setDeleting(null);
          setDeleteBlock(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Eliminar rutina"
        message={`¿Seguro que querés eliminar la rutina "${deleting?.nombre ?? ''}" y sus ejercicios asignados?`}
        confirmLabel="Eliminar"
        danger
        errorTitle={deleteBlock?.title}
        errorDetails={deleteBlock?.details}
      />
    </div>
  );
};
