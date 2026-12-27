import React, { useState } from 'react';
import {
  Dumbbell,
  Wrench,
  Layers,
  Activity,
  ClipboardList,
  CalendarClock,
  Sun,
  Moon,
  Database,
  LogOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../lib/router';
import { BackupModal } from '../ui/BackupModal';

interface AppShellProps {
  currentPath: string;
  children: React.ReactNode;
}

interface NavItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem[] = [
  { path: '/admin/ejercicios', label: 'Ejercicios', shortLabel: 'Ejercicios', icon: Dumbbell },
  { path: '/admin/herramientas', label: 'Herramientas', shortLabel: 'Equipo', icon: Wrench },
  { path: '/admin/grupos', label: 'Grupos Musculares', shortLabel: 'Grupos', icon: Layers },
  { path: '/admin/musculos', label: 'Músculos', shortLabel: 'Músculos', icon: Activity },
];

const USER_NAV: NavItem[] = [
  { path: '/rutinas', label: 'Mis Rutinas', shortLabel: 'Rutinas', icon: ClipboardList },
  { path: '/historial', label: 'Historial y Planificadas', shortLabel: 'Historial', icon: CalendarClock },
];

export const AppShell: React.FC<AppShellProps> = ({ currentPath, children }) => {
  const { currentUser, theme, toggleTheme, logout, showToast } = useApp();
  const [backupOpen, setBackupOpen] = useState(false);

  if (!currentUser) return null;

  const isAdmin = currentUser.es_administrador;
  const navItems = isAdmin ? ADMIN_NAV : USER_NAV;

  const isNavActive = (itemPath: string) => {
    if (currentPath === itemPath) return true;
    if (itemPath === '/rutinas' && (currentPath.startsWith('/rutinas/') || currentPath.startsWith('/entrenar/'))) {
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    logout();
    showToast('Sesión cerrada.', 'info');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar (240px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:left-0 border-r border-[var(--border)] bg-[var(--surface)] z-30">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-[var(--border)]">
          <div className="w-7 h-7 rounded-md bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center shrink-0">
            <Dumbbell className="w-4 h-4 stroke-[2.4]" />
          </div>
          <span className="font-display font-bold text-base tracking-tight">IronTrack</span>
        </div>

        <div className="px-4 py-3.5 border-b border-[var(--border)]">
          <p className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">
            {isAdmin ? 'Administrador' : 'Atleta'}
          </p>
          <p className="text-sm font-semibold text-[var(--foreground)] truncate mt-0.5">
            {currentUser.usuario}
          </p>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto" aria-label="Navegación principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`w-full min-h-[44px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border)] space-y-1">
          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>Respaldo JSON</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 shrink-0" />
                <span>Modo claro</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 shrink-0" />
                <span>Modo oscuro</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[44px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (<= 52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-3 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center shrink-0">
            <Dumbbell className="w-4 h-4 stroke-[2.4]" />
          </div>
          <div className="min-w-0 leading-tight">
            <span className="font-display font-bold text-sm block truncate">IronTrack</span>
            <span className="text-[11px] text-[var(--muted)] block truncate">
              {currentUser.usuario} · {isAdmin ? 'Admin' : 'Usuario'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            aria-label="Respaldo JSON"
            title="Respaldo JSON"
            className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            <Database className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
          >
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-60 pb-[72px] lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (<= 60px) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm flex items-stretch"
        aria-label="Navegación inferior"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.path);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-[var(--accent)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <BackupModal open={backupOpen} onClose={() => setBackupOpen(false)} />
    </div>
  );
};
