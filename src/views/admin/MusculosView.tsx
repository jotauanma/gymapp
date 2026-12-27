import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Activity, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { navigate } from '../../lib/router';
import { normalizeSearch } from '../../lib/format';
import type { Musculo } from '../../types/database';

export const MusculosView: React.FC = () => {
  const { db, createMusculo, updateMusculo, deleteMusculo, showToast } = useApp();

  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Musculo | null>(null);
  const [nombre, setNombre] = useState('');
  const [grupoId, setGrupoId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<Musculo | null>(null);
  const [deleteBlock, setDeleteBlock] = useState<{ title: string; details?: string[] } | null>(null);

  const groupMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const g of db.grupos_musculares) map.set(g.id, g.nombre);
    return map;
  }, [db.grupos_musculares]);

  const sortedGroups = useMemo(
    () => [...db.grupos_musculares].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [db.grupos_musculares]
  );

  const exerciseCountByMuscle = useMemo(() => {
    const map = new Map<number, number>();
    for (const link of db.musculos_por_ejercicio) {
      map.set(link.musculo_id, (map.get(link.musculo_id) ?? 0) + 1);
    }
    return map;
  }, [db.musculos_por_ejercicio]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    return [...db.musculos]
      .sort((a, b) => {
        const gA = groupMap.get(a.grupo_muscular_id) ?? '';
        const gB = groupMap.get(b.grupo_muscular_id) ?? '';
        return gA.localeCompare(gB, 'es') || a.nombre.localeCompare(b.nombre, 'es');
      })
      .filter((m) => {
        if (groupFilter !== 'all' && String(m.grupo_muscular_id) !== groupFilter) return false;
        if (!q) return true;
        const gName = groupMap.get(m.grupo_muscular_id) ?? '';
        return normalizeSearch(m.nombre).includes(q) || normalizeSearch(gName).includes(q);
      });
  }, [db.musculos, groupFilter, groupMap, query]);

  const openCreate = () => {
    setEditing(null);
    setNombre('');
    setGrupoId(sortedGroups[0] ? String(sortedGroups[0].id) : '');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (musculo: Musculo) => {
    setEditing(musculo);
    setNombre(musculo.nombre);
    setGrupoId(String(musculo.grupo_muscular_id));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const gid = Number(grupoId);
    const res = editing ? updateMusculo(editing.id, nombre, gid) : createMusculo(nombre, gid);
    if (!res.ok) {
      setFormError(res.error ?? 'Error al guardar.');
      return;
    }
    showToast(editing ? 'Músculo actualizado.' : 'Músculo creado.');
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    const res = deleteMusculo(deleting.id);
    if (!res.ok) {
      setDeleteBlock({ title: res.error ?? 'No se puede eliminar.', details: res.details });
      return;
    }
    showToast('Músculo eliminado.');
    setDeleting(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Músculos</h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Músculos individuales vinculados a cada grupo muscular.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={sortedGroups.length === 0}
          className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo músculo</span>
        </button>
      </div>

      {sortedGroups.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
            <Activity className="w-5 h-5 text-[var(--muted)]" />
          </div>
          <h2 className="font-display text-base font-bold">Primero creá un grupo muscular</h2>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-sm">
            Cada músculo pertenece a un grupo muscular. Agregá al menos un grupo para comenzar.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin/grupos')}
            className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>Ir a Grupos Musculares</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : db.musculos.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
            <Activity className="w-5 h-5 text-[var(--muted)]" />
          </div>
          <h2 className="font-display text-base font-bold">Sin músculos cargados</h2>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-sm">
            Cargá músculos específicos (ej. Pectoral superior, Dorsal ancho, Cuádriceps) para asignarlos a tus ejercicios.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Crear primer músculo</span>
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar músculo o grupo..."
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              aria-label="Filtrar por grupo muscular"
              className="min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">Todos los grupos</option>
              {sortedGroups.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.nombre}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center text-sm text-[var(--muted)]">
              No se encontraron músculos con los filtros actuales.
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
              <div className="hidden md:grid md:grid-cols-[1fr_1fr_auto_auto] gap-4 px-4 py-2.5 border-b border-[var(--border)] bg-[var(--surface-elevated)]/40 text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">
                <span>Músculo</span>
                <span>Grupo muscular</span>
                <span className="text-right">Ejercicios</span>
                <span className="w-[92px] text-right">Acciones</span>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {filtered.map((musculo) => {
                  const groupName = groupMap.get(musculo.grupo_muscular_id) ?? 'Sin grupo';
                  const exCount = exerciseCountByMuscle.get(musculo.id) ?? 0;
                  return (
                    <div
                      key={musculo.id}
                      className="px-4 py-3 flex md:grid md:grid-cols-[1fr_1fr_auto_auto] items-center justify-between gap-3 md:gap-4 hover:bg-[var(--surface-elevated)]/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--foreground)] truncate">
                          {musculo.nombre}
                        </p>
                        <p className="text-xs text-[var(--muted)] mt-0.5 md:hidden">
                          {groupName} · <span className="font-mono-num">{exCount}</span>{' '}
                          {exCount === 1 ? 'ejercicio' : 'ejercicios'}
                        </p>
                      </div>
                      <span className="hidden md:block text-sm text-[var(--muted)] truncate">
                        {groupName}
                      </span>
                      <span className="hidden md:block text-sm font-mono-num text-[var(--muted)] text-right min-w-[60px]">
                        {exCount}
                      </span>
                      <div className="flex items-center justify-end gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(musculo)}
                          aria-label={`Editar ${musculo.nombre}`}
                          className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleting(musculo);
                            setDeleteBlock(null);
                          }}
                          aria-label={`Eliminar ${musculo.nombre}`}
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
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar músculo' : 'Nuevo músculo'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="musculo-nombre" className="block text-sm font-medium">
              Nombre *
            </label>
            <input
              id="musculo-nombre"
              type="text"
              autoFocus
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Pectoral mayor, Deltoides lateral"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="musculo-grupo" className="block text-sm font-medium">
              Grupo muscular *
            </label>
            <select
              id="musculo-grupo"
              required
              value={grupoId}
              onChange={(e) => setGrupoId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
            >
              {sortedGroups.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.nombre}
                </option>
              ))}
            </select>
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
              {editing ? 'Guardar cambios' : 'Crear músculo'}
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
        title="Eliminar músculo"
        message={`¿Seguro que querés eliminar "${deleting?.nombre ?? ''}"?`}
        confirmLabel="Eliminar"
        danger
        errorTitle={deleteBlock?.title}
        errorDetails={deleteBlock?.details}
      />
    </div>
  );
};
