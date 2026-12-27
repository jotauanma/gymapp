import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { normalizeSearch } from '../../lib/format';
import type { Herramienta } from '../../types/database';

export const HerramientasView: React.FC = () => {
  const { db, createHerramienta, updateHerramienta, deleteHerramienta, showToast } = useApp();

  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Herramienta | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<Herramienta | null>(null);
  const [deleteBlock, setDeleteBlock] = useState<{ title: string; details?: string[] } | null>(null);

  const usageCount = useMemo(() => {
    const map = new Map<number, number>();
    for (const l of db.herramientas_por_ejercicio) {
      map.set(l.herramienta_id, (map.get(l.herramienta_id) ?? 0) + 1);
    }
    return map;
  }, [db.herramientas_por_ejercicio]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    return [...db.herramientas]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      .filter(
        (h) =>
          !q ||
          normalizeSearch(h.nombre).includes(q) ||
          normalizeSearch(h.descripcion ?? '').includes(q)
      );
  }, [db.herramientas, query]);

  const openCreate = () => {
    setEditing(null);
    setNombre('');
    setDescripcion('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: Herramienta) => {
    setEditing(item);
    setNombre(item.nombre);
    setDescripcion(item.descripcion ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = editing
      ? updateHerramienta(editing.id, nombre, descripcion)
      : createHerramienta(nombre, descripcion);
    if (!res.ok) {
      setFormError(res.error ?? 'Error al guardar.');
      return;
    }
    showToast(editing ? 'Herramienta actualizada.' : 'Herramienta creada.');
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    const res = deleteHerramienta(deleting.id);
    if (!res.ok) {
      setDeleteBlock({ title: res.error ?? 'No se puede eliminar.', details: res.details });
      return;
    }
    showToast('Herramienta eliminada.');
    setDeleting(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Herramientas</h1>
          <p className="text-sm text-[var(--muted)] mt-0.5">
            Equipamiento, bancos, barras, poleas y accesorios del gimnasio.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva herramienta</span>
        </button>
      </div>

      {db.herramientas.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar herramienta..."
            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      )}

      {db.herramientas.length === 0 ? (
        <div className="p-8 sm:p-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center flex flex-col items-center">
          <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center mb-3">
            <Wrench className="w-5 h-5 text-[var(--muted)]" />
          </div>
          <h2 className="font-display text-base font-bold">Sin herramientas cargadas</h2>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-sm">
            Registrá mancuernas, barras, bancos regulables o poleas con su descripción técnica para mostrarla durante el entrenamiento.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Crear primera herramienta</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center text-sm text-[var(--muted)]">
          No se encontraron herramientas para "{query}".
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="hidden md:grid md:grid-cols-[240px_1fr_auto_auto] gap-4 px-4 py-2.5 border-b border-[var(--border)] bg-[var(--surface-elevated)]/40 text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">
            <span>Herramienta</span>
            <span>Descripción</span>
            <span className="text-right">En ejercicios</span>
            <span className="w-[92px] text-right">Acciones</span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {filtered.map((item) => {
              const count = usageCount.get(item.id) ?? 0;
              return (
                <div
                  key={item.id}
                  className="px-4 py-3 flex md:grid md:grid-cols-[240px_1fr_auto_auto] items-start md:items-center justify-between gap-3 md:gap-4 hover:bg-[var(--surface-elevated)]/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--foreground)]">{item.nombre}</p>
                    {item.descripcion && (
                      <p className="text-xs text-[var(--muted)] mt-0.5 line-clamp-2 md:hidden">
                        {item.descripcion}
                      </p>
                    )}
                    <p className="text-xs text-[var(--muted)] mt-1 md:hidden font-mono-num">
                      Usada en {count} {count === 1 ? 'ejercicio' : 'ejercicios'}
                    </p>
                  </div>
                  <p className="hidden md:block text-sm text-[var(--muted)] line-clamp-2">
                    {item.descripcion ?? '—'}
                  </p>
                  <span className="hidden md:block text-sm font-mono-num text-[var(--muted)] text-right min-w-[60px]">
                    {count}
                  </span>
                  <div className="flex items-center justify-end gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Editar ${item.nombre}`}
                      className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleting(item);
                        setDeleteBlock(null);
                      }}
                      aria-label={`Eliminar ${item.nombre}`}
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
        title={editing ? 'Editar herramienta' : 'Nueva herramienta'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="herramienta-nombre" className="block text-sm font-medium">
              Nombre *
            </label>
            <input
              id="herramienta-nombre"
              type="text"
              autoFocus
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Mancuerna, Banco inclinado, Barra olímpica"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="herramienta-desc" className="block text-sm font-medium">
              Descripción <span className="text-[var(--muted)] font-normal">(opcional)</span>
            </label>
            <textarea
              id="herramienta-desc"
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Notas de ajuste, agarre o características de esta herramienta..."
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
              {editing ? 'Guardar cambios' : 'Crear herramienta'}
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
        title="Eliminar herramienta"
        message={`¿Seguro que querés eliminar "${deleting?.nombre ?? ''}"?`}
        confirmLabel="Eliminar"
        danger
        errorTitle={deleteBlock?.title}
        errorDetails={deleteBlock?.details}
      />
    </div>
  );
};
