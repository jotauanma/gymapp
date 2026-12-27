import React, { useRef, useState } from 'react';
import { Download, Upload, AlertTriangle, CheckCircle2, FileJson } from 'lucide-react';
import { Modal } from './Modal';
import { useApp } from '../../context/AppContext';
import { validateBackupObject } from '../../lib/storage';
import type { DatabaseTables, ValidationResult } from '../../types/database';
import { navigate } from '../../lib/router';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  allowExport?: boolean;
}

const TABLE_LABELS: Record<keyof DatabaseTables, string> = {
  usuarios: 'Usuarios',
  grupos_musculares: 'Grupos musculares',
  musculos: 'Músculos',
  herramientas: 'Herramientas',
  ejercicios: 'Ejercicios',
  musculos_por_ejercicio: 'Músculos por ejercicio',
  herramientas_por_ejercicio: 'Herramientas por ejercicio',
  rutinas: 'Rutinas',
  ejercicios_por_rutina: 'Ejercicios por rutina',
  historial_de_rutinas: 'Sesiones (historial y planificadas)',
  ejercicios_realizados: 'Ejercicios realizados',
};

export const BackupModal: React.FC<BackupModalProps> = ({
  open,
  onClose,
  allowExport = true,
}) => {
  const { exportBackup, importBackup, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);

  const resetImport = () => {
    setSelectedFileName(null);
    setValidation(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetImport();
    onClose();
  };

  const handleExport = () => {
    const filename = exportBackup();
    showToast(`Respaldo descargado: ${filename}`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = validateBackupObject(parsed);
      setValidation(result);
    } catch {
      setValidation({
        valid: false,
        error: 'El archivo seleccionado no es un JSON válido.',
      });
    }
  };

  const handleConfirmImport = () => {
    if (!validation?.valid || !validation.tables) return;
    const { sessionKept } = importBackup(validation.tables);
    resetImport();
    onClose();
    if (!sessionKept) {
      showToast('Respaldo importado. Iniciá sesión con un usuario del respaldo.', 'info');
      navigate('/login');
    } else {
      showToast('Respaldo importado correctamente.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Respaldo de datos (JSON)"
      subtitle="Exportá o restaurá las 11 tablas completas de tu base local."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        {allowExport && (
          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--foreground)]">
                Exportar base actual
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Descarga un archivo .json portátil con catálogo, rutinas e historial.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Download className="w-4 h-4" />
              Exportar JSON
            </button>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--foreground)]">
              Importar respaldo previo
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Seleccioná un archivo .json generado por IronTrack para revisar su contenido antes de reemplazar tus datos locales.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[52px] px-4 py-3 rounded-lg border border-dashed border-[var(--border)] hover:border-[var(--accent)] bg-[var(--surface-elevated)]/30 hover:bg-[var(--surface-elevated)]/60 text-sm font-medium text-[var(--foreground)] flex items-center justify-center gap-2.5 transition-colors"
          >
            <Upload className="w-4 h-4 text-[var(--accent)]" />
            {selectedFileName ? (
              <span className="truncate">{selectedFileName}</span>
            ) : (
              <span>Seleccionar archivo .json</span>
            )}
          </button>

          {validation && !validation.valid && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-sm">
              <AlertTriangle className="w-5 h-5 text-[var(--danger)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[var(--foreground)]">Archivo no compatible</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">{validation.error}</p>
              </div>
            </div>
          )}

          {validation?.valid && validation.summary && (
            <div className="space-y-3 p-4 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)]/30">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--success)]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Estructura validada (11 tablas)</span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {(Object.keys(TABLE_LABELS) as (keyof DatabaseTables)[]).map((key) => (
                  <div
                    key={key}
                    className="flex items-center justify-between py-1 border-b border-[var(--border)]/60"
                  >
                    <span className="text-[var(--muted)] truncate pr-2">{TABLE_LABELS[key]}</span>
                    <span className="font-mono-num font-semibold text-[var(--foreground)]">
                      {validation.summary![key]}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2 p-2.5 rounded-md bg-[var(--warning-soft)] text-xs text-[var(--foreground)]">
                <FileJson className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
                <span>
                  Al confirmar, se sobrescribirá toda la base local actual con los registros de este archivo.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetImport}
                  className="min-h-[44px] px-4 rounded-lg border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-elevated)] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="min-h-[44px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold transition-colors"
                >
                  Confirmar e importar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
