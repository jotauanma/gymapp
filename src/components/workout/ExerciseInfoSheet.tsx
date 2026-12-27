import React, { useEffect } from 'react';
import { X, Wrench, BookOpen, Compass, Activity } from 'lucide-react';
import { formatToolLabel } from '../../lib/format';
import type { Ejercicio, Herramienta } from '../../types/database';

export interface ExerciseInfoPayload {
  exercise: Ejercicio;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  focusedTool?: {
    tool: Herramienta;
    cantidad: number | null;
    angulo: number | null;
  } | null;
  allTools: Array<{
    tool: Herramienta;
    cantidad: number | null;
    angulo: number | null;
  }>;
}

interface ExerciseInfoSheetProps {
  data: ExerciseInfoPayload | null;
  onClose: () => void;
}

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--foreground)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedNotes: React.FC<{ text: string; muted?: boolean }> = ({ text, muted = false }) => {
  const blocks = text.trim().split(/\n\n+/);
  const textColor = muted ? 'text-[var(--muted)]' : 'text-[var(--foreground)]/90';

  return (
    <div className={`space-y-2.5 text-sm leading-relaxed ${textColor}`}>
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n');
        const allBullets = lines.every((line) => /^\s*[-*]\s+/.test(line));
        if (allBullets) {
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-1">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInlineBold(line.replace(/^\s*[-*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bIdx} className="whitespace-pre-line">
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInlineBold(line)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};

export const ExerciseInfoSheet: React.FC<ExerciseInfoSheetProps> = ({ data, onClose }) => {
  useEffect(() => {
    if (!data) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [data, onClose]);

  if (!data) return null;

  const { exercise, primaryMuscles, secondaryMuscles, focusedTool, allTools } = data;
  const toolsWithDesc = focusedTool
    ? focusedTool.tool.descripcion
      ? [focusedTool]
      : []
    : allTools.filter((item) => Boolean(item.tool.descripcion));

  const hasToolDesc = toolsWithDesc.length > 0;
  const hasMuscles = primaryMuscles.length > 0 || secondaryMuscles.length > 0;
  const hasExDesc = Boolean(exercise.descripcion?.trim());
  const hasExTech = Boolean(exercise.tecnica?.trim());
  const hasAnyContent = hasToolDesc || hasMuscles || hasExDesc || hasExTech;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Información técnica de ${exercise.nombre}`}
    >
      <div
        className="w-full sm:max-w-md max-h-[85vh] flex flex-col rounded-t-2xl sm:rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="w-10 h-1 rounded-full bg-[var(--border)]" />
        </div>

        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-[var(--border)]">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold leading-snug">{exercise.nombre}</h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              {exercise.requiere_maquina ? 'Requiere máquina' : 'Casa / equipo modesto'}
              {focusedTool && (
                <span className="font-mono-num text-[var(--accent)]">
                  {' '}
                  ·{' '}
                  {formatToolLabel(
                    focusedTool.tool.nombre,
                    focusedTool.cantidad,
                    focusedTool.angulo
                  )}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto space-y-4">
          {!hasAnyContent ? (
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              No hay descripción ni notas técnicas registradas para este elemento.
            </p>
          ) : (
            <>
              {hasToolDesc && (
                <section className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    <Wrench className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>
                      {focusedTool ? 'Descripción de la herramienta' : 'Herramientas'}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {toolsWithDesc.map((item) => (
                      <div key={item.tool.id} className="space-y-0.5">
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {formatToolLabel(item.tool.nombre, item.cantidad, item.angulo)}
                        </p>
                        <FormattedNotes text={item.tool.descripcion ?? ''} muted />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {hasMuscles && (
                <section className="space-y-2 pt-2 first:pt-0 border-t first:border-t-0 border-[var(--border)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    <Activity className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Músculos involucrados</span>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    {primaryMuscles.length > 0 && (
                      <p className="text-[var(--foreground)]">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)] mr-1.5">
                          Principales:
                        </span>
                        {primaryMuscles.join(' · ')}
                      </p>
                    )}
                    {secondaryMuscles.length > 0 && (
                      <p className="text-[var(--muted)]">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground)]/75 mr-1.5">
                          Secundarios:
                        </span>
                        {secondaryMuscles.join(' · ')}
                      </p>
                    )}
                  </div>
                </section>
              )}

              {hasExDesc && (
                <section className="space-y-1.5 pt-2 first:pt-0 border-t first:border-t-0 border-[var(--border)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Descripción del ejercicio</span>
                  </div>
                  <FormattedNotes text={exercise.descripcion ?? ''} />
                </section>
              )}

              {hasExTech && (
                <section className="space-y-1.5 pt-2 first:pt-0 border-t first:border-t-0 border-[var(--border)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    <Compass className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Técnica de ejecución</span>
                  </div>
                  <FormattedNotes text={exercise.tecnica ?? ''} />
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
