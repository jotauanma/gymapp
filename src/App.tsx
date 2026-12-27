import React, { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { navigate, useHashRoute } from './lib/router';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/Toast';
import { LoginView } from './views/LoginView';
import { EjerciciosView } from './views/admin/EjerciciosView';
import { HerramientasView } from './views/admin/HerramientasView';
import { GruposMuscularesView } from './views/admin/GruposMuscularesView';
import { MusculosView } from './views/admin/MusculosView';
import { RutinasView } from './views/user/RutinasView';
import { RutinaEditorView } from './views/user/RutinaEditorView';
import { EntrenamientoActivoView } from './views/user/EntrenamientoActivoView';
import { HistorialView } from './views/user/HistorialView';

const RouterView: React.FC = () => {
  const { currentUser } = useApp();
  const path = useHashRoute();

  useEffect(() => {
    if (!currentUser) {
      if (path !== '/login') {
        navigate('/login');
      }
      return;
    }

    if (currentUser.es_administrador) {
      if (
        path === '/' ||
        path === '/login' ||
        !path.startsWith('/admin/')
      ) {
        navigate('/admin/ejercicios');
      }
    } else {
      if (
        path === '/' ||
        path === '/login' ||
        path.startsWith('/admin/')
      ) {
        navigate('/rutinas');
      }
    }
  }, [currentUser, path]);

  if (!currentUser) {
    return <LoginView />;
  }

  let content: React.ReactNode = null;

  if (currentUser.es_administrador) {
    if (path === '/admin/herramientas') {
      content = <HerramientasView />;
    } else if (path === '/admin/grupos') {
      content = <GruposMuscularesView />;
    } else if (path === '/admin/musculos') {
      content = <MusculosView />;
    } else {
      content = <EjerciciosView />;
    }
  } else {
    const rutinaMatch = path.match(/^\/rutinas\/(\d+)$/);
    const entrenarMatch = path.match(/^\/entrenar\/(\d+)$/);

    if (rutinaMatch) {
      content = <RutinaEditorView rutinaId={Number(rutinaMatch[1])} />;
    } else if (entrenarMatch) {
      content = <EntrenamientoActivoView historialId={Number(entrenarMatch[1])} />;
    } else if (path === '/historial') {
      content = <HistorialView />;
    } else {
      content = <RutinasView />;
    }
  }

  return <AppShell currentPath={path}>{content}</AppShell>;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <RouterView />
      <ToastContainer />
    </AppProvider>
  );
};

export default App;
