import React, { useState } from 'react';
import { Dumbbell, Sun, Moon, Upload, AlertCircle, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { navigate } from '../lib/router';
import { BackupModal } from '../components/ui/BackupModal';

export const LoginView: React.FC = () => {
  const { login, theme, toggleTheme, showToast } = useApp();
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(usuario, contrasena);
    if (!res.ok || !res.data) {
      setError(res.error ?? 'No se pudo iniciar sesión.');
      return;
    }
    showToast(`Bienvenido, ${res.data.usuario}.`);
    navigate(res.data.es_administrador ? '/admin/ejercicios' : '/rutinas');
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col">
      {/* Top utility bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center">
            <Dumbbell className="w-4 h-4 stroke-[2.4]" />
          </div>
          <span className="font-display font-bold text-base tracking-tight">IronTrack</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            className="min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] text-xs sm:text-sm font-medium text-[var(--foreground)] inline-flex items-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4 text-[var(--accent)]" />
            <span>Importar JSON</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
            className="min-w-[44px] min-h-[44px] px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] text-xs sm:text-sm font-medium text-[var(--foreground)] inline-flex items-center justify-center gap-2 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
          </button>
        </div>
      </header>

      {/* Main centered card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm">
          <div className="mb-6">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Iniciar sesión
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1.5 leading-relaxed">
              Ingresá con tu cuenta local para administrar el catálogo o entrenar tus rutinas.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-5 sm:p-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-4"
          >
            <div className="space-y-1.5">
              <label htmlFor="login-usuario" className="block text-sm font-medium">
                Usuario
              </label>
              <input
                id="login-usuario"
                type="text"
                autoComplete="username"
                autoFocus
                required
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="Ej. usuario o admin"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-contrasena" className="block text-sm font-medium">
                Contraseña
              </label>
              <input
                id="login-contrasena"
                type="password"
                autoComplete="current-password"
                required
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none transition-colors"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 rounded-lg bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs font-medium text-[var(--foreground)]"
              >
                <AlertCircle className="w-4 h-4 text-[var(--danger)] shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Entrar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[var(--border)]/70 flex flex-col gap-1.5 text-xs text-[var(--muted)]">
            <p className="font-medium text-[var(--foreground)]/80">Cuentas iniciales disponibles:</p>
            <p>
              Administrador: <span className="font-mono-num text-[var(--foreground)]">admin</span> /{' '}
              <span className="font-mono-num text-[var(--foreground)]">admin</span>
            </p>
            <p>
              Usuario: <span className="font-mono-num text-[var(--foreground)]">usuario</span> /{' '}
              <span className="font-mono-num text-[var(--foreground)]">1234</span>
            </p>
          </div>
        </div>
      </main>

      <BackupModal open={backupOpen} onClose={() => setBackupOpen(false)} allowExport={false} />
    </div>
  );
};
