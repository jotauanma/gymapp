# IronTrack — Gestor de Rutinas y Entrenamientos

Aplicación web SPA 100% frontend diseñada para GitHub Pages, construida con React, TypeScript, Vite y Tailwind CSS v4. Replica íntegramente las 11 tablas del esquema relacional en `localStorage` con respaldo portable en JSON.

## Características principales

- **Roles y autenticación local**: Inicio de sesión contra la tabla `usuarios`.
  - Administrador por defecto: `admin` / `admin`
  - Usuario por defecto: `usuario` / `1234`
- **Catálogo de Administrador**: CRUD completo con búsqueda instantánea y validación de integridad referencial para Grupos Musculares, Músculos, Herramientas y Ejercicios (incluyendo vínculos `musculos_por_ejercicio` y `herramientas_por_ejercicio` con cantidad y ángulo).
- **Gestión de Usuario**:
  - **Mis Rutinas**: Creación/edición de rutinas filtradas por `usuario_id`, editor de ejercicios con series/repeticiones objetivo y reordenamiento dinámico (botones táctiles y drag-and-drop).
  - **Entrenamiento Activo**: Ejercicios en orden exacto, herramientas interactivas con popover/hoja inferior táctil para descripción y técnica, auto-guardado inmediato de series, repeticiones del último set, pesos y notas.
  - **Historial y Planificadas**: Programación de sesiones futuras (`fecha_planificada`), inicio directo desde planificadas y registro completo de entrenamientos completados.
- **Respaldo portable en JSON**: Exportación e importación de las 11 tablas con validación de estructura y vista previa antes de sobrescribir.
- **Tema oscuro y claro**: Modo oscuro grafito + acento lima por defecto, con conmutador visible a modo claro de alto contraste.

## Scripts

```bash
npm install
npm run dev      # Servidor de desarrollo local
npm run build    # Verificación TypeScript + compilación para producción (dist/)
npm run preview  # Vista previa local del build de producción
```

## Despliegue en GitHub Pages

El proyecto utiliza enrutamiento por hash (`#/ruta`) y `base: './'` en `vite.config.ts`, por lo que la carpeta `dist/` generada por `npm run build` puede publicarse directamente en GitHub Pages (en raíz o en subdirectorio de repositorio) sin errores 404.
