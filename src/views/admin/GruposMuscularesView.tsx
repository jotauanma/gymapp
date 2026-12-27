import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Layers } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { normalizeSearch } from '../../lib/format';
import type { GrupoMuscular } from '../../types/database';

export const GruposMuscularesView: React.FC = () => {
  const {
    db,
    createGrupoMuscular,
    updateGrupoMuscular,
    deleteGrupoMuscular,
    showToast,
  } = useApp();

  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GrupoMuscular | null>(null);
  const [nombre, setNombre] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<GrupoMuscular | null>(null);
  const [deleteBlock, setDeleteBlock] = useState<{ title: string; details?: string[] } | null>(null);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    return [...db.grupos_musculares]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      .filter((g) => !q || normalizeSearch(g.nombre).includes(q));
  }, [db.grupos_musculares, query]);

  const muscleCountByGroup = useMemo(() => {
    const map = new Map<number, number>();
    for (const m of db.musculos) {
      map.set(m.grupo_muscular_id, (map.get(m.grupo_muscular_id) ?? 0) + 1);
    }
    return map;
  }, [db.musculos]);

  const openCreate = () => {
    setEditing(null);
    setNombre('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (grupo: GrupoMuscular) => {
    setEditing(grupo);
    setNombre(grupo.nombre);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = editing
      ? updateGrupoMuscular(editing.id, nombre)
      : createGrupoMuscular(nombre);
    if (!res.ok) {
      setFormError(res.error ?? 'Error al guardar.');
      return;
    }
    showToast(editing ? 'Grupo muscular actualizado.' : 'Grupo muscular creado.');
    setModalOpen(false);
  };

  const handleRequestDelete = (grupo: GrupoMuscular) => {
    setDeleting(grupo);
    setDeleteBlock(null);
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    const res = deleteGrupoMuscular(deleting.id);
    if (!res.ok) {
      setDeleteBlock({ title: res.error ?? 'No se puede eliminar.', details: res.details });
      return;
    }
    showToast('Grupo muscular eliminado.');
    setDeleting(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Grupos Musculares</h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Categorías principales para organizar los músculos del catálogo.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo grupo</span>
        </button>
      </div>

      {db.grupos_musculares.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar grupo muscular..."
            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      )}

      {db.grupos_musculares.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
            <Layers className="w-5 h-5 text-[var(--muted)]" />
          </div>
          <h2 className="font-display text-base font-bold">Sin grupos musculares todavía</h2>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-sm">
            Creá grupos como Pecho, Espalda, Piernas u Hombros para luego cargar músculos específicos.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Crear primer grupo muscular</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center text-sm text-[var(--muted)]">
          No se encontraron grupos para "{query}".
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="divide-y divide-[var(--border)]">
            {filtered.map((grupo) => {
              const count = muscleCountByGroup.get(grupo.id) ?? 0;
              return (
                <div
                  key={grupo.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--surface-elevated)]/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--foreground)] truncate">
                      {grupo.nombre}
                    </p>
                    <p className="text-xs text-[var(--muted)] mt-0.5 font-mono-num">
                      {count} {count === 1 ? 'músculo' : 'músculos'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(grupo)}
                      aria-label={`Editar ${grupo.nombre}`}
                      className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDelete(grupo)}
                      aria-label={`Eliminar ${grupo.nombre}`}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar grupo muscular' : 'Nuevo grupo muscular'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="grupo-nombre" className="block text-sm font-medium">
              Nombre *
            </label>
            <input
              id="grupo-nombre"
              type="text"
              autoFocus
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Espalda, Piernas, Pecho"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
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
              {editing ? 'Guardar cambios' : 'Crear grupo'}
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
        title="Eliminar grupo muscular"
        message={`¿Seguro que querés eliminar "${deleting?.nombre ?? ''}"?`}
        confirmLabel="Eliminar"
        danger
        errorTitle={deleteBlock?.title}
        errorDetails={deleteBlock?.details}
      />
    </div>
  );
};
