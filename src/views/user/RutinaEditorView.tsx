import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Pencil,
  Trash2,
  Play,
  Search,
  Dumbbell,
  Home,
  Building2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../lib/router';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { formatToolLabel, normalizeSearch, parseNullableInt } from '../../lib/format';
import type { EjercicioPorRutina } from '../../types/database';

interface RutinaEditorViewProps {
  rutinaId: number;
}

export const RutinaEditorView: React.FC<RutinaEditorViewProps> = ({ rutinaId }) => {
  const {
    db,
    currentUser,
    addEjercicioARutina,
    updateEjercicioPorRutina,
    reorderEjerciciosDeRutina,
    removeEjercicioDeRutina,
    iniciarRutinaAhora,
    showToast,
  } = useApp();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [searchCatalog, setSearchCatalog] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [onlyHomeGear, setOnlyHomeGear] = useState(false);
  const [selectedExId, setSelectedExId] = useState<number | null>(null);
  const [setsInput, setSetsInput] = useState('3');
  const [repsInput, setRepsInput] = useState('10');

  const [editingRow, setEditingRow] = useState<EjercicioPorRutina | null>(null);
  const [editSets, setEditSets] = useState('');
  const [editReps, setEditReps] = useState('');

  const [deletingRow, setDeletingRow] = useState<{ row: EjercicioPorRutina; name: string } | null>(
    null
  );
  const [deleteBlock, setDeleteBlock] = useState<{ title: string; details?: string[] } | null>(null);

  const [draggedId, setDraggedId] = useState<number | null>(null);

  const rutina = useMemo(
    () => db.rutinas.find((r) => r.id === rutinaId && r.usuario_id === currentUser?.id) ?? null,
    [db.rutinas, rutinaId, currentUser]
  );

  const exerciseMap = useMemo(() => {
    const map = new Map(db.ejercicios.map((e) => [e.id, e]));
    return map;
  }, [db.ejercicios]);

  const toolMap = useMemo(() => {
    const map = new Map(db.herramientas.map((h) => [h.id, h]));
    return map;
  }, [db.herramientas]);

  const muscleMap = useMemo(
    () => new Map(db.musculos.map((m) => [m.id, m])),
    [db.musculos]
  );

  const groupMap = useMemo(
    () => new Map(db.grupos_musculares.map((g) => [g.id, g.nombre])),
    [db.grupos_musculares]
  );

  const sortedGroups = useMemo(
    () => [...db.grupos_musculares].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [db.grupos_musculares]
  );

  const items = useMemo(() => {
    return db.ejercicios_por_rutina
      .filter((item) => item.rutina_id === rutinaId)
      .sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999) || a.id - b.id);
  }, [db.ejercicios_por_rutina, rutinaId]);

  const catalogList = useMemo(() => {
    const q = normalizeSearch(searchCatalog);
    const selectedGroupId = groupFilter === 'all' ? null : Number(groupFilter);

    return [...db.ejercicios]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      .map((ex) => {
        const links = db.musculos_por_ejercicio.filter((l) => l.ejercicio_id === ex.id);
        const primaryMuscles = links
          .filter((l) => l.rol === 'principal')
          .map((l) => muscleMap.get(l.musculo_id)?.nombre)
          .filter((n): n is string => Boolean(n));
        const secondaryMuscles = links
          .filter((l) => l.rol === 'secundario')
          .map((l) => muscleMap.get(l.musculo_id)?.nombre)
          .filter((n): n is string => Boolean(n));
        const groupIds = new Set<number>();
        const groupNames: string[] = [];
        for (const l of links) {
          const m = muscleMap.get(l.musculo_id);
          if (m && !groupIds.has(m.grupo_muscular_id)) {
            groupIds.add(m.grupo_muscular_id);
            const gName = groupMap.get(m.grupo_muscular_id);
            if (gName) groupNames.push(gName);
          }
        }
        return { ex, primaryMuscles, secondaryMuscles, groupIds, groupNames };
      })
      .filter(({ ex, primaryMuscles, secondaryMuscles, groupIds, groupNames }) => {
        if (onlyHomeGear && ex.requiere_maquina) return false;
        if (selectedGroupId !== null && !groupIds.has(selectedGroupId)) return false;
        if (!q) return true;
        return (
          normalizeSearch(ex.nombre).includes(q) ||
          normalizeSearch(ex.descripcion ?? '').includes(q) ||
          primaryMuscles.some((m) => normalizeSearch(m).includes(q)) ||
          secondaryMuscles.some((m) => normalizeSearch(m).includes(q)) ||
          groupNames.some((g) => normalizeSearch(g).includes(q))
        );
      });
  }, [
    db.ejercicios,
    db.musculos_por_ejercicio,
    groupFilter,
    groupMap,
    muscleMap,
    onlyHomeGear,
    searchCatalog,
  ]);

  if (!rutina) {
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
        <div className="p-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center">
          <p className="text-sm text-[var(--muted)]">La rutina solicitada no existe o no pertenece a tu cuenta.</p>
        </div>
      </div>
    );
  }

  const getToolsForExercise = (ejercicioId: number) =>
    db.herramientas_por_ejercicio
      .filter((h) => h.ejercicio_id === ejercicioId)
      .map((link) => {
        const tool = toolMap.get(link.herramienta_id);
        return tool ? formatToolLabel(tool.nombre, link.cantidad, link.angulo) : null;
      })
      .filter((t): t is string => Boolean(t));

  const moveItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const ids = items.map((i) => i.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIndex, 0, moved);
    reorderEjerciciosDeRutina(rutina.id, ids);
  };

  const handleDropOn = (targetId: number) => {
    if (draggedId === null || draggedId === targetId) return;
    const ids = items.map((i) => i.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    reorderEjerciciosDeRutina(rutina.id, ids);
    setDraggedId(null);
  };

  const openAddModal = () => {
    setSearchCatalog('');
    setGroupFilter('all');
    setSelectedExId(db.ejercicios[0]?.id ?? null);
    setSetsInput('3');
    setRepsInput('10');
    setAddModalOpen(true);
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExId) return;
    const res = addEjercicioARutina(
      rutina.id,
      selectedExId,
      parseNullableInt(setsInput),
      parseNullableInt(repsInput)
    );
    if (!res.ok) {
      showToast(res.error ?? 'Error al agregar ejercicio.', 'error');
      return;
    }
    showToast('Ejercicio agregado a la rutina.');
    setAddModalOpen(false);
  };

  const openEditRow = (row: EjercicioPorRutina) => {
    setEditingRow(row);
    setEditSets(row.objetivo_sets !== null ? String(row.objetivo_sets) : '');
    setEditReps(row.objetivo_repeticiones !== null ? String(row.objetivo_repeticiones) : '');
  };

  const handleSaveRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    const res = updateEjercicioPorRutina(
      editingRow.id,
      parseNullableInt(editSets),
      parseNullableInt(editReps)
    );
    if (!res.ok) {
      showToast(res.error ?? 'Error al actualizar.', 'error');
      return;
    }
    showToast('Objetivos actualizados.');
    setEditingRow(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingRow) return;
    const res = removeEjercicioDeRutina(deletingRow.row.id);
    if (!res.ok) {
      setDeleteBlock({ title: res.error ?? 'No se puede quitar.', details: res.details });
      return;
    }
    showToast('Ejercicio quitado de la rutina.');
    setDeletingRow(null);
  };

  const handleStartWorkout = () => {
    if (items.length === 0) {
      showToast('Agregá al menos un ejercicio primero.', 'info');
      return;
    }
    const res = iniciarRutinaAhora(rutina.id);
    if (res.ok && res.data) {
      navigate(`/entrenar/${res.data.id}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => navigate('/rutinas')}
          className="self-start min-h-[40px] px-2.5 -ml-2.5 rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Mis Rutinas</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">{rutina.nombre}</h1>
            {rutina.descripcion && (
              <p className="text-sm text-[var(--muted)] mt-0.5">{rutina.descripcion}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4 text-[var(--accent)]" />
              <span>Agregar ejercicio</span>
            </button>
            {items.length > 0 && (
              <button
                type="button"
                onClick={handleStartWorkout}
                className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Entrenar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
            <Dumbbell className="w-5 h-5 text-[var(--muted)]" />
          </div>
          <h2 className="font-display text-base font-bold">Esta rutina aún no tiene ejercicios</h2>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-md">
            {db.ejercicios.length === 0
              ? 'El catálogo de ejercicios está vacío. Iniciá sesión como administrador para cargar ejercicios o importá un archivo JSON de respaldo.'
              : 'Agregá ejercicios del catálogo y definí las series, repeticiones y el orden de ejecución.'}
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar primer ejercicio</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-[var(--muted)]">
            Usá las flechas o arrastrá cada fila para cambiar el orden de ejecución.
          </p>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] overflow-hidden">
            {items.map((item, idx) => {
              const ex = exerciseMap.get(item.ejercicio_id);
              const tools = getToolsForExercise(item.ejercicio_id);
              const targetSummary =
                item.objetivo_sets !== null || item.objetivo_repeticiones !== null
                  ? `${item.objetivo_sets ?? '—'} series × ${item.objetivo_repeticiones ?? '—'} reps`
                  : 'Sin objetivo definido';

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggedId(item.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOn(item.id)}
                  onDragEnd={() => setDraggedId(null)}
                  className={`px-3 sm:px-4 py-3 flex items-center gap-2 sm:gap-3 transition-colors ${
                    draggedId === item.id
                      ? 'bg-[var(--accent-soft)]/50 opacity-70'
                      : 'hover:bg-[var(--surface-elevated)]/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="hidden sm:flex text-[var(--muted)] cursor-grab active:cursor-grabbing p-1"
                      title="Arrastrar para reordenar"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <span className="w-7 h-7 rounded-md bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-mono-num font-semibold flex items-center justify-center text-[var(--foreground)]">
                      {item.orden ?? idx + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--foreground)] truncate">
                      {ex?.nombre ?? `Ejercicio #${item.ejercicio_id}`}
                    </p>
                    <p className="text-xs text-[var(--muted)] mt-0.5 font-mono-num">
                      {targetSummary}
                      {tools.length > 0 && (
                        <span className="font-sans"> · {tools.join(' · ')}</span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Subir ejercicio"
                      className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label="Bajar ejercicio"
                      className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditRow(item)}
                      aria-label="Editar objetivos"
                      className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingRow({
                          row: item,
                          name: ex?.nombre ?? `Ejercicio #${item.ejercicio_id}`,
                        });
                        setDeleteBlock(null);
                      }}
                      aria-label="Quitar ejercicio"
                      className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add exercise modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Agregar ejercicio a la rutina"
        maxWidthClass="max-w-lg"
      >
        {db.ejercicios.length === 0 ? (
          <div className="space-y-3 py-2">
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Todavía no hay ejercicios cargados en el catálogo. Para agregar ejercicios a tus rutinas, primero el administrador debe crearlos desde su panel o podés importar un respaldo JSON.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-sm font-semibold"
              >
                Entendido
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAddExercise} className="space-y-4">
            <div className="space-y-2.5">
              <div className="grid sm:grid-cols-[1fr_190px] gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchCatalog}
                    onChange={(e) => setSearchCatalog(e.target.value)}
                    placeholder="Buscar ejercicio, músculo o grupo..."
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {sortedGroups.length > 0 && (
                  <select
                    value={groupFilter}
                    onChange={(e) => setGroupFilter(e.target.value)}
                    aria-label="Filtrar por grupo muscular"
                    className="w-full min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="all">Todos los grupos</option>
                    {sortedGroups.map((g) => (
                      <option key={g.id} value={String(g.id)}>
                        {g.nombre}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div
                role="group"
                aria-label="Modo de equipamiento"
                className="flex p-1 rounded-lg border border-[var(--border)] bg-[var(--background)]"
              >
                <button
                  type="button"
                  onClick={() => setOnlyHomeGear(false)}
                  className={`flex-1 min-h-[36px] px-3 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    !onlyHomeGear
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Gimnasio completo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyHomeGear(true)}
                  className={`flex-1 min-h-[36px] px-3 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    onlyHomeGear
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Casa / equipo modesto</span>
                </button>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto rounded-lg border border-[var(--border)] divide-y divide-[var(--border)] bg-[var(--background)]">
              {catalogList.length === 0 ? (
                <p className="p-4 text-xs text-center text-[var(--muted)]">
                  No se encontraron ejercicios con los filtros actuales.
                </p>
              ) : (
                catalogList.map(({ ex, primaryMuscles, secondaryMuscles }) => {
                  const selected = selectedExId === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setSelectedExId(ex.id)}
                      className={`w-full px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-[var(--foreground)]'
                          : 'hover:bg-[var(--surface-elevated)]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            selected ? 'text-[var(--accent)]' : 'text-[var(--foreground)]'
                          }`}
                        >
                          {ex.nombre}
                        </p>
                        <span className="text-[11px] text-[var(--muted)] shrink-0">
                          {ex.requiere_maquina ? 'Máquina' : 'Equipo modesto'}
                        </span>
                      </div>
                      {primaryMuscles.length > 0 && (
                        <p className="text-xs text-[var(--muted)] truncate mt-0.5">
                          Principal: {primaryMuscles.join(' · ')}
                        </p>
                      )}
                      {secondaryMuscles.length > 0 && (
                        <p className="text-[11px] text-[var(--muted)]/80 truncate">
                          Secundario: {secondaryMuscles.join(' · ')}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="add-sets" className="block text-sm font-medium">
                  Objetivo series
                </label>
                <input
                  id="add-sets"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={setsInput}
                  onChange={(e) => setSetsInput(e.target.value)}
                  placeholder="Ej. 4"
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="add-reps" className="block text-sm font-medium">
                  Objetivo reps
                </label>
                <input
                  id="add-reps"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={repsInput}
                  onChange={(e) => setRepsInput(e.target.value)}
                  placeholder="Ej. 10"
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-elevated)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!selectedExId}
                className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-sm font-semibold"
              >
                Agregar
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit targets modal */}
      <Modal
        open={Boolean(editingRow)}
        onClose={() => setEditingRow(null)}
        title="Editar objetivos"
        subtitle={
          editingRow
            ? exerciseMap.get(editingRow.ejercicio_id)?.nombre ?? `Ejercicio #${editingRow.ejercicio_id}`
            : undefined
        }
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleSaveRow} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="edit-sets" className="block text-sm font-medium">
                Series objetivo
              </label>
              <input
                id="edit-sets"
                type="number"
                inputMode="numeric"
                min="1"
                value={editSets}
                onChange={(e) => setEditSets(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="edit-reps" className="block text-sm font-medium">
                Reps objetivo
              </label>
              <input
                id="edit-reps"
                type="number"
                inputMode="numeric"
                min="1"
                value={editReps}
                onChange={(e) => setEditReps(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm font-mono-num focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingRow(null)}
              className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-elevated)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold"
            >
              Guardar
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingRow)}
        onClose={() => {
          setDeletingRow(null);
          setDeleteBlock(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Quitar ejercicio de la rutina"
        message={`¿Seguro que querés quitar "${deletingRow?.name ?? ''}" de esta rutina?`}
        confirmLabel="Quitar"
        danger
        errorTitle={deleteBlock?.title}
        errorDetails={deleteBlock?.details}
      />
    </div>
  );
};
