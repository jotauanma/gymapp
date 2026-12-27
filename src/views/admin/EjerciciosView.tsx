import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Dumbbell, X, Home, Building2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { formatToolLabel, normalizeSearch, parseNullableFloat, parseNullableInt } from '../../lib/format';
import type { Ejercicio, MusculoRol } from '../../types/database';

interface DraftToolRow {
  herramienta_id: number;
  cantidad: string;
  angulo: string;
}

type EquipmentFilter = 'all' | 'home' | 'machine';

export const EjerciciosView: React.FC = () => {
  const { db, createEjercicio, updateEjercicio, deleteEjercicio, showToast } = useApp();

  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Ejercicio | null>(null);

  // Form fields
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [tecnica, setTecnica] = useState('');
  const [requiereMaquina, setRequiereMaquina] = useState(false);
  const [selectedMuscles, setSelectedMuscles] = useState<Record<number, MusculoRol>>({});
  const [toolRows, setToolRows] = useState<DraftToolRow[]>([]);
  const [toolToAdd, setToolToAdd] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<Ejercicio | null>(null);
  const [deleteBlock, setDeleteBlock] = useState<{ title: string; details?: string[] } | null>(null);

  const muscleMap = useMemo(() => {
    const map = new Map<number, { nombre: string; grupo_muscular_id: number }>();
    for (const m of db.musculos) map.set(m.id, m);
    return map;
  }, [db.musculos]);

  const toolMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const h of db.herramientas) map.set(h.id, h.nombre);
    return map;
  }, [db.herramientas]);

  const groupMap = useMemo(
    () => new Map(db.grupos_musculares.map((g) => [g.id, g.nombre])),
    [db.grupos_musculares]
  );

  const sortedGroups = useMemo(
    () => [...db.grupos_musculares].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [db.grupos_musculares]
  );

  const musclesByGroup = useMemo(() => {
    return sortedGroups
      .map((g) => ({
        group: g,
        muscles: db.musculos
          .filter((m) => m.grupo_muscular_id === g.id)
          .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      }))
      .filter((entry) => entry.muscles.length > 0);
  }, [sortedGroups, db.musculos]);

  const sortedTools = useMemo(
    () => [...db.herramientas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [db.herramientas]
  );

  const enrichedExercises = useMemo(() => {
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

        const tools = db.herramientas_por_ejercicio
          .filter((l) => l.ejercicio_id === ex.id)
          .map((l) => {
            const name = toolMap.get(l.herramienta_id);
            if (!name) return null;
            return formatToolLabel(name, l.cantidad, l.angulo);
          })
          .filter((n): n is string => Boolean(n));

        return { exercise: ex, primaryMuscles, secondaryMuscles, groupIds, groupNames, tools };
      });
  }, [
    db.ejercicios,
    db.herramientas_por_ejercicio,
    db.musculos_por_ejercicio,
    groupMap,
    muscleMap,
    toolMap,
  ]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    const selectedGroupId = groupFilter === 'all' ? null : Number(groupFilter);

    return enrichedExercises.filter(
      ({ exercise, primaryMuscles, secondaryMuscles, groupIds, groupNames, tools }) => {
        if (equipmentFilter === 'home' && exercise.requiere_maquina) return false;
        if (equipmentFilter === 'machine' && !exercise.requiere_maquina) return false;
        if (selectedGroupId !== null && !groupIds.has(selectedGroupId)) return false;
        if (!q) return true;
        return (
          normalizeSearch(exercise.nombre).includes(q) ||
          normalizeSearch(exercise.descripcion ?? '').includes(q) ||
          primaryMuscles.some((m) => normalizeSearch(m).includes(q)) ||
          secondaryMuscles.some((m) => normalizeSearch(m).includes(q)) ||
          groupNames.some((g) => normalizeSearch(g).includes(q)) ||
          tools.some((t) => normalizeSearch(t).includes(q))
        );
      }
    );
  }, [enrichedExercises, equipmentFilter, groupFilter, query]);

  const openCreate = () => {
    setEditing(null);
    setNombre('');
    setDescripcion('');
    setTecnica('');
    setRequiereMaquina(false);
    setSelectedMuscles({});
    setToolRows([]);
    setToolToAdd(sortedTools[0] ? String(sortedTools[0].id) : '');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (ex: Ejercicio) => {
    setEditing(ex);
    setNombre(ex.nombre);
    setDescripcion(ex.descripcion ?? '');
    setTecnica(ex.tecnica ?? '');
    setRequiereMaquina(ex.requiere_maquina);

    const muscleRoleMap: Record<number, MusculoRol> = {};
    for (const l of db.musculos_por_ejercicio) {
      if (l.ejercicio_id === ex.id) {
        muscleRoleMap[l.musculo_id] = l.rol;
      }
    }
    setSelectedMuscles(muscleRoleMap);

    const existingTools = db.herramientas_por_ejercicio
      .filter((l) => l.ejercicio_id === ex.id)
      .map((l) => ({
        herramienta_id: l.herramienta_id,
        cantidad: l.cantidad !== null ? String(l.cantidad) : '',
        angulo: l.angulo !== null ? String(l.angulo) : '',
      }));
    setToolRows(existingTools);

    const firstUnused = sortedTools.find(
      (t) => !existingTools.some((et) => et.herramienta_id === t.id)
    );
    setToolToAdd(firstUnused ? String(firstUnused.id) : '');
    setFormError(null);
    setModalOpen(true);
  };

  // Cycle: unselected -> principal -> secundario -> unselected
  const cycleMuscleRole = (id: number) => {
    setSelectedMuscles((prev) => {
      const current = prev[id];
      const next = { ...prev };
      if (!current) {
        next[id] = 'principal';
      } else if (current === 'principal') {
        next[id] = 'secundario';
      } else {
        delete next[id];
      }
      return next;
    });
  };

  const availableToolsToAdd = useMemo(
    () => sortedTools.filter((t) => !toolRows.some((r) => r.herramienta_id === t.id)),
    [sortedTools, toolRows]
  );

  const handleAddToolRow = () => {
    const id = Number(toolToAdd);
    if (!id || toolRows.some((r) => r.herramienta_id === id)) return;
    const nextRows = [...toolRows, { herramienta_id: id, cantidad: '', angulo: '' }];
    setToolRows(nextRows);
    const nextUnused = sortedTools.find(
      (t) => !nextRows.some((r) => r.herramienta_id === t.id)
    );
    setToolToAdd(nextUnused ? String(nextUnused.id) : '');
  };

  const handleRemoveToolRow = (herramienta_id: number) => {
    const nextRows = toolRows.filter((r) => r.herramienta_id !== herramienta_id);
    setToolRows(nextRows);
    if (!toolToAdd) {
      setToolToAdd(String(herramienta_id));
    }
  };

  const updateToolRow = (
    herramienta_id: number,
    field: 'cantidad' | 'angulo',
    value: string
  ) => {
    setToolRows((prev) =>
      prev.map((row) =>
        row.herramienta_id === herramienta_id ? { ...row, [field]: value } : row
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const musculos = Object.entries(selectedMuscles).map(([idStr, rol]) => ({
      musculo_id: Number(idStr),
      rol,
    }));
    const payload = {
      nombre,
      descripcion,
      tecnica,
      requiere_maquina: requiereMaquina,
      musculos,
      herramientas: toolRows.map((row) => ({
        herramienta_id: row.herramienta_id,
        cantidad: parseNullableInt(row.cantidad),
        angulo: parseNullableFloat(row.angulo),
      })),
    };
    const res = editing ? updateEjercicio(editing.id, payload) : createEjercicio(payload);
    if (!res.ok) {
      setFormError(res.error ?? 'Error al guardar.');
      return;
    }
    showToast(editing ? 'Ejercicio actualizado.' : 'Ejercicio creado.');
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    const res = deleteEjercicio(deleting.id);
    if (!res.ok) {
      setDeleteBlock({ title: res.error ?? 'No se puede eliminar.', details: res.details });
      return;
    }
    showToast('Ejercicio eliminado.');
    setDeleting(null);
  };

  const selectedCount = Object.keys(selectedMuscles).length;
  const primaryCount = Object.values(selectedMuscles).filter((r) => r === 'principal').length;
  const secondaryCount = selectedCount - primaryCount;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Ejercicios</h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Catálogo técnico con músculos principales y secundarios, equipamiento y ejecución.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo ejercicio</span>
        </button>
      </div>

      {db.ejercicios.length > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, músculo, grupo o herramienta..."
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {sortedGroups.length > 0 && (
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                aria-label="Filtrar ejercicios por grupo muscular"
                className="min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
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
            aria-label="Filtrar por equipamiento disponible"
            className="inline-flex p-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] self-start"
          >
            <button
              type="button"
              onClick={() => setEquipmentFilter('all')}
              className={`min-h-[36px] px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                equipmentFilter === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Gimnasio completo</span>
            </button>
            <button
              type="button"
              onClick={() => setEquipmentFilter('home')}
              className={`min-h-[36px] px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                equipmentFilter === 'home'
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Casa / equipo modesto</span>
            </button>
            <button
              type="button"
              onClick={() => setEquipmentFilter('machine')}
              className={`min-h-[36px] px-3 rounded-md text-xs font-semibold transition-colors ${
                equipmentFilter === 'machine'
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              Solo máquinas
            </button>
          </div>
        </div>
      )}

      {db.ejercicios.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
            <Dumbbell className="w-5 h-5 text-[var(--muted)]" />
          </div>
          <h2 className="font-display text-base font-bold">Catálogo de ejercicios vacío</h2>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-md">
            Creá ejercicios con su descripción, técnica, músculos principales/secundarios y herramientas.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Crear primer ejercicio</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center text-sm text-[var(--muted)]">
          No se encontraron ejercicios con los filtros actuales.
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="hidden lg:grid lg:grid-cols-[1.2fr_1.1fr_0.9fr_auto] gap-4 px-4 py-2.5 border-b border-[var(--border)] bg-[var(--surface-elevated)]/40 text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">
            <span>Ejercicio</span>
            <span>Músculos (principal / secundario)</span>
            <span>Herramientas</span>
            <span className="w-[92px] text-right">Acciones</span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {filtered.map(({ exercise, primaryMuscles, secondaryMuscles, tools }) => (
              <div
                key={exercise.id}
                className="px-4 py-3.5 flex lg:grid lg:grid-cols-[1.2fr_1.1fr_0.9fr_auto] items-start lg:items-center justify-between gap-3 lg:gap-4 hover:bg-[var(--surface-elevated)]/40 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{exercise.nombre}</p>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5">
                    {exercise.requiere_maquina ? 'Requiere máquina' : 'Casa / equipo modesto'}
                  </p>
                  {exercise.descripcion && (
                    <p className="text-xs text-[var(--muted)] mt-1 line-clamp-2">
                      {exercise.descripcion}
                    </p>
                  )}
                  <div className="lg:hidden mt-1.5 space-y-0.5 text-xs text-[var(--muted)]">
                    {primaryMuscles.length > 0 && (
                      <p className="truncate">
                        <span className="text-[var(--foreground)]/80 font-medium">Principal:</span>{' '}
                        {primaryMuscles.join(' · ')}
                      </p>
                    )}
                    {secondaryMuscles.length > 0 && (
                      <p className="truncate">
                        <span className="text-[var(--foreground)]/70">Secundario:</span>{' '}
                        {secondaryMuscles.join(' · ')}
                      </p>
                    )}
                    {tools.length > 0 && (
                      <p className="truncate font-mono-num">
                        <span className="font-sans text-[var(--foreground)]/70">Equipo:</span>{' '}
                        {tools.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="hidden lg:block text-xs leading-relaxed space-y-0.5">
                  {primaryMuscles.length > 0 && (
                    <p className="text-[var(--foreground)]">
                      <span className="text-[var(--accent)] font-semibold">P:</span>{' '}
                      {primaryMuscles.join(' · ')}
                    </p>
                  )}
                  {secondaryMuscles.length > 0 && (
                    <p className="text-[var(--muted)]">
                      <span className="font-semibold">S:</span> {secondaryMuscles.join(' · ')}
                    </p>
                  )}
                  {primaryMuscles.length === 0 && secondaryMuscles.length === 0 && (
                    <span className="text-[var(--muted)]">—</span>
                  )}
                </div>

                <p className="hidden lg:block text-xs text-[var(--muted)] font-mono-num leading-relaxed">
                  {tools.length > 0 ? tools.join(' · ') : '—'}
                </p>

                <div className="flex items-center justify-end gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(exercise)}
                    aria-label={`Editar ${exercise.nombre}`}
                    className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleting(exercise);
                      setDeleteBlock(null);
                    }}
                    aria-label={`Eliminar ${exercise.nombre}`}
                    className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar ejercicio' : 'Nuevo ejercicio'}
        subtitle="Definí datos técnicos, equipamiento y músculos principales o secundarios."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="ej-nombre" className="block text-sm font-medium">
              Nombre *
            </label>
            <input
              id="ej-nombre"
              type="text"
              autoFocus
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Press inclinado con mancuernas"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-3 p-3 rounded-lg border border-[var(--border)] bg-[var(--background)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={requiereMaquina}
              onChange={(e) => setRequiereMaquina(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[var(--accent)]"
            />
            <span className="text-sm leading-snug">
              <span className="font-semibold text-[var(--foreground)] block">
                Requiere máquina o polea de gimnasio comercial
              </span>
              <span className="text-xs text-[var(--muted)]">
                Dejalo desmarcado si se puede hacer en casa con peso libre, banco básico, bandas o peso corporal.
              </span>
            </span>
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ej-desc" className="block text-sm font-medium">
                Descripción <span className="text-[var(--muted)] font-normal">(opcional)</span>
              </label>
              <textarea
                id="ej-desc"
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Resumen breve del movimiento y objetivo..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ej-tecnica" className="block text-sm font-medium">
                Técnica de ejecución{' '}
                <span className="text-[var(--muted)] font-normal">(opcional)</span>
              </label>
              <textarea
                id="ej-tecnica"
                rows={3}
                value={tecnica}
                onChange={(e) => setTecnica(e.target.value)}
                placeholder="Postura, recorrido, control excéntrico, respiración..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none resize-y"
              />
            </div>
          </div>

          {/* Músculos por ejercicio (principal / secundario) */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-sm font-semibold">Músculos trabajados</span>
                <p className="text-[11px] text-[var(--muted)]">
                  1 toque = Principal · 2 toques = Secundario · 3 toques = Quitar
                </p>
              </div>
              <span className="text-xs text-[var(--muted)] font-mono-num">
                {primaryCount} P · {secondaryCount} S
              </span>
            </div>

            {musclesByGroup.length === 0 ? (
              <p className="text-xs text-[var(--muted)] py-2">
                Aún no hay músculos cargados en el catálogo. Podés cargarlos luego en la sección Músculos.
              </p>
            ) : (
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {musclesByGroup.map(({ group, muscles }) => (
                  <div key={group.id} className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                      {group.nombre}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {muscles.map((m) => {
                        const role = selectedMuscles[m.id];
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => cycleMuscleRole(m.id)}
                            className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                              role === 'principal'
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                                : role === 'secundario'
                                  ? 'border-[var(--foreground)]/40 bg-[var(--surface-elevated)] text-[var(--foreground)] font-medium'
                                  : 'border-[var(--border)] bg-[var(--background)] text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)]'
                            }`}
                          >
                            {role === 'principal' && (
                              <span className="font-mono-num text-[10px] font-bold">P</span>
                            )}
                            {role === 'secundario' && (
                              <span className="font-mono-num text-[10px] font-bold opacity-80">
                                S
                              </span>
                            )}
                            <span>{m.nombre}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Herramientas por ejercicio */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            <span className="text-sm font-semibold block">Herramientas y configuración</span>

            {sortedTools.length === 0 ? (
              <p className="text-xs text-[var(--muted)] py-1">
                Aún no hay herramientas cargadas. Podés crearlas en la sección Herramientas.
              </p>
            ) : (
              <>
                {availableToolsToAdd.length > 0 && (
                  <div className="flex gap-2">
                    <select
                      value={toolToAdd}
                      onChange={(e) => setToolToAdd(e.target.value)}
                      aria-label="Seleccionar herramienta para agregar"
                      className="flex-1 min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
                    >
                      {availableToolsToAdd.map((t) => (
                        <option key={t.id} value={String(t.id)}>
                          {t.nombre}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddToolRow}
                      className="min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] hover:border-[var(--accent)] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Agregar</span>
                    </button>
                  </div>
                )}

                {toolRows.length > 0 && (
                  <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--background)]">
                    {toolRows.map((row) => (
                      <div
                        key={row.herramienta_id}
                        className="p-3 flex flex-col sm:flex-row sm:items-center gap-2.5"
                      >
                        <span className="text-sm font-medium flex-1 truncate">
                          {toolMap.get(row.herramienta_id) ?? `ID #${row.herramienta_id}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                            <span>Cant.</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min="1"
                              step="1"
                              placeholder="—"
                              value={row.cantidad}
                              onChange={(e) =>
                                updateToolRow(row.herramienta_id, 'cantidad', e.target.value)
                              }
                              className="w-16 min-h-[38px] px-2 rounded-md border border-[var(--border)] bg-[var(--surface)] text-sm font-mono-num text-center text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                            <span>Ángulo °</span>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="any"
                              placeholder="—"
                              value={row.angulo}
                              onChange={(e) =>
                                updateToolRow(row.herramienta_id, 'angulo', e.target.value)
                              }
                              className="w-20 min-h-[38px] px-2 rounded-md border border-[var(--border)] bg-[var(--surface)] text-sm font-mono-num text-center text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveToolRow(row.herramienta_id)}
                            aria-label="Quitar herramienta"
                            className="w-[38px] h-[38px] flex items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {formError && <p className="text-xs text-[var(--danger)] font-medium">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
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
              {editing ? 'Guardar cambios' : 'Crear ejercicio'}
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
        title="Eliminar ejercicio"
        message={`¿Seguro que querés eliminar "${deleting?.nombre ?? ''}"? También se quitarán sus vínculos con músculos y herramientas.`}
        confirmLabel="Eliminar"
        danger
        errorTitle={deleteBlock?.title}
        errorDetails={deleteBlock?.details}
      />
    </div>
  );
};
