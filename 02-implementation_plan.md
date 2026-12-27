# Plan de Implementación — IronTrack (Gestor de Rutinas y Entrenamientos)

Aplicación web SPA 100% frontend diseñada para GitHub Pages, enfocada en la gestión de catálogo de ejercicios (rol Administrador) y la planificación, ejecución y registro de rutinas de entrenamiento (rol Usuario) con persistencia local en el navegador y respaldo portable en JSON.

---

## Revisión del Usuario y Decisiones Críticas

> [!IMPORTANT]
> Este plan refleja exactamente las definiciones confirmadas en la entrevista inicial y respeta íntegramente el esquema relacional de `sql_draft.txt`. Revisalo antes de continuar con la construcción.

- **Datos iniciales (Seed Data)**: Base vacía al primer inicio, precargando únicamente los dos usuarios por defecto: `admin` / `admin` (`es_administrador: true`) y `usuario` / `1234` (`es_administrador: false`).
- **Dirección visual**: Modo oscuro por defecto sobre paleta grafito neutro con acento lima energético y conmutador visible a modo claro de alto contraste.
- **Gestión de cuentas**: Limitada estrictamente a los dos usuarios precargados para el MVP (sin auto-registro ni CRUD de usuarios; el inicio de sesión valida contra la tabla `usuarios`, preservando cualquier usuario adicional que provenga de un archivo JSON importado).
- **Planificación de sesiones**: Se incluye la programación de sesiones futuras usando `fecha_planificada` y estado `ejecutada: false` en `historial_de_rutinas`, con posibilidad de iniciarlas cuando llegue el momento (sin temporizador de descanso).
- **Respaldo de datos (JSON)**: Botón accesible tanto para Administrador como para Usuario para exportar toda la base local en un archivo `.json` descargable e importar un respaldo previo con validación de integridad y confirmación antes de sobrescribir.

---

## 1. Visión General y Concepto Principal

- **Qué hace**: Reemplaza planillas dispersas por una aplicación móvil-first y responsive que replica fielmente las 11 tablas del esquema SQL en almacenamiento local. Permite al administrador estructurar grupos musculares, músculos, herramientas y ejercicios (con sus relaciones de músculos y herramientas con cantidad/ángulo), y al usuario armar rutinas con orden dinámico, planificar sesiones o entrenar en vivo registrando series, repeticiones finales, pesos y notas.
- **Audiencia / Roles**:
  - **Administrador (`es_administrador: true`)**: Curador del catálogo técnico de ejercicios, musculatura y equipamiento.
  - **Usuario (`es_administrador: false`)**: Persona que arma sus rutinas, planifica sus días de entrenamiento y registra su progreso cómodamente desde el celular en el gimnasio.
- **Valor principal**: Cero infraestructura de servidor (lista para GitHub Pages sin errores 404), operación instantánea offline, controles pensados para una sola mano en el teléfono y portabilidad total de datos entre dispositivos mediante JSON.

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujos Principales de Usuario

1. **Inicio de Sesión y Portabilidad**:
   - Pantalla limpia y directa centrada en la autenticación (`usuario` y `contrasena` contra la tabla `usuarios`), con acceso visible al cambio de tema (oscuro/claro) y a la importación rápida de un respaldo JSON (útil al abrir la app en un dispositivo nuevo antes de iniciar sesión).
   - Al autenticar, redirige automáticamente al panel correspondiente según `es_administrador`.

2. **Flujo del Administrador (`es_administrador: true`)**:
   - Navegación por secciones del catálogo: **Ejercicios**, **Herramientas**, **Grupos Musculares** y **Músculos**.
   - CRUD completo para cada entidad con búsqueda instantánea en cliente y estados vacíos claros con llamada a la acción directa ("Crear primer grupo muscular", etc.).
   - Dentro del editor de **Ejercicios**, gestión integrada de las tablas intermedias:
     - `musculos_por_ejercicio`: selector múltiple agrupado por grupo muscular.
     - `herramientas_por_ejercicio`: asignación de herramientas con campos opcionales de `cantidad` (entero) y `angulo` (decimal en grados).
   - Validación de integridad referencial antes de eliminar registros en uso (avisando qué ejercicios, músculos o rutinas dependen del ítem para evitar datos huérfanos).

3. **Flujo del Usuario (`es_administrador: false`)**:
   - **Mis Rutinas**: Lista de rutinas filtradas estrictamente por `usuario_id`. Permite crear/editar/eliminar rutinas (`nombre`, `descripcion`), abrir el editor de ejercicios de la rutina (`ejercicios_por_rutina` con `objetivo_sets`, `objetivo_repeticiones` y reordenamiento dinámico del campo `orden` mediante botones táctiles subir/bajar y arrastre), **Iniciar ahora** o **Planificar sesión** (`fecha_planificada`).
   - **Vista de Entrenamiento Activo**:
     - Muestra los ejercicios en el orden exacto (`orden`) de la rutina, indicando objetivo de series/repeticiones y las herramientas configuradas (mostrando `cantidad` y `angulo` cuando apliquen, p. ej., `2× Mancuerna · 30°`).
     - **Popover / Bottom Sheet táctil informativo**: Al tocar el botón de información del ejercicio o tocar directamente el nombre de cualquier herramienta configurada, se abre un popover adaptable (hoja inferior en móvil, popover anclado en escritorio) que muestra solo las secciones con contenido existente: descripción de la herramienta (`herramientas.descripcion`), descripción del ejercicio (`ejercicios.descripcion`) y técnica de ejecución (`ejercicios.tecnica`).
     - Formulario ágil por ejercicio para registrar `ejercicios_realizados`: `sets_realizados`, `repeticiones_alcanzadas_en_ultimo_set`, `peso_objetivo_kg`, `peso_inicial_kg`, `peso_final_kg` y `notas`, con guardado inmediato en la sesión actual y acción principal para finalizar la rutina (`ejecutada: true`, `fecha_ejecutada: now()` y `notas` generales de la sesión).
   - **Historial y Planificadas**:
     - Pestañas segmentadas para alternar entre **Planificadas** (`ejecutada: false`, con botón directo "Iniciar sesión" que abre el entrenamiento y pasa a ejecutada al finalizar) y **Completadas** (`ejecutada: true`), con vista de detalle completo de cada ejercicio realizado, posibilidad de editar registros/notas o eliminar entradas del historial.

### Identidad Visual y Tema

- **Dirección Estética**: Técnico-deportivo minimalista y preciso. Superficies planas con elevación de un solo nivel, divisiones sutiles de 1px y protagonismo absoluto a los datos numéricos y a la legibilidad en movimiento.
- **Paleta de Colores (Disciplina 60-30-10)**:
  - **Modo Oscuro (Default)**:
    - `--background`: `#0E1012` (grafito profundo neutro, 60%).
    - `--surface`: `#16191D` y `--surface-elevated`: `#1E2228` con borde hairline `#2A2F37` (30%).
    - `--foreground`: `#F3F5F7` y `--muted`: `#949CA8`.
    - `--accent`: `#B8F229` (lima energético) con texto sobre acento `#0E1012` (contraste >13:1 WCAG AAA, 10% estrictamente en CTA principal, tab activa y foco).
  - **Modo Claro (Conmutador visible)**:
    - `--background`: `#F6F7F8` (gris frío muy claro, 60%).
    - `--surface`: `#FFFFFF` con borde hairline `#E2E6EB` (30%).
    - `--foreground`: `#111418` y `--muted`: `#5B6472`.
    - `--accent`: `#4D7C0F` (lima oscuro/musgo de alto contraste para texto y botones primarios con texto `#FFFFFF`, garantizando WCAG AA ≥ 4.5:1 en modo claro) y tinte suave `#ECFCCB` para estados seleccionados sutiles.
  - **Estados Semánticos**: Acompañados siempre de etiqueta textual o ícono (nunca solo color): Completado (`#16A34A` / `#4ADE80`), Planificado (`#D97706` / `#FBBF24`), Error/Eliminar (`#DC2626` / `#F87171`).
  - Se declarará `@custom-variant dark (&:where(.dark, .dark *));` en CSS para que el cambio manual de tema en `<html>` opere sin conflictos ni hacks `!important`.
- **Tipografía y Jerarquía**:
  - **Display / Títulos**: `Archivo` (pesos 600–700), enérgica y geométrica sin caer en clichés genéricos.
  - **Cuerpo / UI**: `Plus Jakarta Sans` (pesos 400–600), alta legibilidad en pantallas móviles pequeñas y formularios densos.
  - **Datos numéricos / Pesos / Series / Ángulos**: `JetBrains Mono` con `font-variant-numeric: tabular-nums` para alineación vertical impecable.
- **Ergonomía Móvil y Expansión Desktop**:
  - **Móvil (375px–430px)**: Barra superior compacta (≤52px) + barra de navegación inferior fija (≤60px) manteniendo el total de superficies fijas por debajo del 15% de la altura del viewport. Todos los objetivos táctiles (botones, ítems de orden, disparadores de popover) tienen al menos `44×44px`.
  - **Escritorio (≥1024px)**: Se expande limpiamente a un layout completo de barra lateral izquierda (240px) + contenedor principal amplio (`max-w-6xl`) con tablas de alta densidad en el panel Admin y grillas de 2 columnas en Rutinas e Historial.
  - **Disciplina Anti-Ruido**: Sin cajas "pill" para metadatos estáticos (se muestran como texto limpio separado por `·`), sin bordes laterales gruesos, sin tarjetas anidadas dentro de tarjetas y sin indicadores falsos de telemetría.

### Retroalimentación Interactiva y Estados

- Transiciones rápidas (≤180ms) usando solo `transform` y `opacity`.
- Confirmaciones en línea o modales propios (nunca `window.alert` ni `window.confirm`) para acciones destructivas e importación de JSON.
- Notificaciones toast discretas al guardar cambios, exportar/importar datos o finalizar un entrenamiento.
- Estados vacíos instructivos y accionables dado que la base inicia vacía (por ejemplo, si el usuario intenta agregar ejercicios a una rutina cuando el catálogo aún está vacío, se explica claramente que el administrador debe cargar ejercicios o importar un JSON).

---

## 3. Decisiones Clave de Producto y Compromisos

- **Persistencia en `localStorage` con repositorio tipado**
  - *Enfoque elegido*: Almacenamiento sincronizado en `localStorage` bajo una clave versionada, manteniendo una estructura plana que refleja 1:1 las 11 tablas SQL con generador de IDs autoincrementales por tabla.
  - *Por qué*: Para un MVP orientado a datos textuales y numéricos (rutinas, catálogo e historial), `localStorage` ofrece lectura/escritura síncrona inmediata, cero complejidad de migraciones asíncronas y serialización directa para el export/import en JSON.
  - *Alternativas consideradas*: IndexedDB (mayor capacidad para binarios, pero innecesariamente complejo para registros tabulares livianos sin archivos multimedia).
- **Enrutamiento basado en Hash (`#/ruta`) y `base: './'` en Vite**
  - *Enfoque elegido*: Gestión de rutas sincronizada con `window.location.hash` (p. ej. `#/login`, `#/rutinas`, `#/rutinas/3`, `#/entrenar/12`, `#/historial`, `#/admin/ejercicios`) y rutas relativas en el build de producción.
  - *Por qué*: Garantiza compatibilidad total con GitHub Pages en subdirectorios (`usuario.github.io/repositorio/`) sin errores 404 al recargar ni necesidad de hacks de redirección.
  - *Alternativas consideradas*: History API (`BrowserRouter`), que devuelve 404 al refrescar subrutas en hosting estático de GitHub Pages.
- **Integridad Referencial en Borrados**
  - *Enfoque elegido*: Replicar el comportamiento `ON DELETE NO ACTION` del esquema SQL validando referencias antes de borrar (con opción clara de ver qué depende del registro, o borrado en cascada explícito únicamente para filas puente propias de un ejercicio/rutina al eliminar ese padre con confirmación).
  - *Por qué*: Evita referencias rotas en historiales o rutinas existentes mientras mantiene la edición ágil para el usuario.

---

## 4. Arquitectura Técnica y Estrategia de Datos *(Referencia Técnica)*

### Diagrama de Arquitectura y Componentes

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     CAPA DE PERSISTENCIA LOCAL                          │
│  localStorage (Schema v1: 11 tablas SQL + contadores ID + tema/sesión)  │
│        ▲                                                │               │
│        │ Lectura/Escritura atómica                      │ Export /      │
│        │ + Seed inicial (admin / usuario)               │ Import JSON   │
│        ▼                                                ▼               │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │        Store Reactivo & Servicios de Dominio (Context/Hook)       │  │
│  │  • Auth (login/logout contra tabla usuarios)                      │  │
│  │  • Tema (oscuro default / claro, sincronizado con <html.dark>)    │  │
│  │  • CRUD Catálogo Admin + validación FK                            │  │
│  │  • CRUD Rutinas, Reordenamiento, Planificación e Historial        │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │
                    Hash Router (#/...) + Guard de Rol
                                   │
       ┌───────────────────────────┴───────────────────────────┐
       ▼                                                       ▼
┌─────────────────────────────┐                 ┌─────────────────────────────┐
│    VISTA ADMINISTRADOR      │                 │       VISTA USUARIO         │
│   (es_administrador: true)  │                 │   (es_administrador: false) │
├─────────────────────────────┤                 ├─────────────────────────────┤
│ • Ejercicios (+ vínculos    │                 │ • Mis Rutinas (CRUD +       │
│   músculos y herramientas   │                 │   asignación y reorden      │
│   con cantidad/ángulo)      │                 │   dinámico de ejercicios)   │
│ • Herramientas (CRUD)       │                 │ • Planificar Sesión         │
│ • Grupos Musculares (CRUD)  │                 │   (fecha_planificada)       │
│ • Músculos (CRUD + grupo)   │                 │ • Entrenamiento Activo      │
│ • Respaldo JSON + Tema      │                 │   (orden, herramientas,     │
│                             │                 │    popover táctil desc/téc, │
│                             │                 │    registro de series/peso) │
│                             │                 │ • Historial & Planificadas  │
│                             │                 │ • Respaldo JSON + Tema      │
└─────────────────────────────┘                 └─────────────────────────────┘
```

### Modelo de Datos y Relaciones (11 Tablas)

- **Seguridad y Sesiones**: `usuarios` (`id`, `usuario`, `contrasena`, `es_administrador`, `creado`).
- **Catálogo (Admin)**:
  - `grupos_musculares` (`id`, `nombre`) 1 ── * `musculos` (`id`, `nombre`, `grupo_muscular_id`).
  - `ejercicios` (`id`, `nombre`, `descripcion`, `tecnica`).
  - `herramientas` (`id`, `nombre`, `descripcion`).
  - `musculos_por_ejercicio` (`ejercicio_id`, `musculo_id`).
  - `herramientas_por_ejercicio` (`ejercicio_id`, `herramienta_id`, `cantidad`, `angulo`).
- **Entrenamiento (Usuario, filtrado por `usuario_id`)**:
  - `rutinas` (`id`, `nombre`, `descripcion`, `usuario_id`) 1 ── * `ejercicios_por_rutina` (`id`, `rutina_id`, `ejercicio_id`, `objetivo_sets`, `objetivo_repeticiones`, `orden`).
  - `historial_de_rutinas` (`id`, `rutina_id`, `ejecutada`, `fecha_planificada`, `fecha_ejecutada`, `notas`, `usuario_id`) 1 ── * `ejercicios_realizados` (`id`, `ejercicio_de_rutina_id`, `sets_realizados`, `repeticiones_alcanzadas_en_ultimo_set`, `peso_objetivo_kg`, `peso_inicial_kg`, `peso_final_kg`, `notas`, `historial_rutina_id`).

### Mapeo de Interacciones y Transiciones de Estado

- **Login & Sesión**: Al enviar credenciales se busca coincidencia exacta en `usuarios`; ante error se muestra mensaje claro sin recargar. El ID del usuario activo se persiste en `localStorage` para mantener la sesión tras recargas hasta pulsar "Cerrar sesión".
- **Exportar / Importar JSON**:
  - *Exportar*: Serializa las 11 tablas en un JSON legible con marca de fecha y dispara la descarga (`irontrack-backup-YYYY-MM-DD.json`).
  - *Importar*: Lee un `.json` seleccionado por el usuario, valida la presencia y tipos de las 11 colecciones y las llaves mínimas, muestra un resumen de conteos antes de confirmar, reemplaza la base local y sincroniza la sesión activa (si el usuario actual ya no existe en el backup, redirige a `#/login`).
- **Reordenamiento de `ejercicios_por_rutina`**: Botones táctiles de subir/bajar y soporte drag-and-drop recalculan secuencialmente el campo `orden` (`1, 2, 3...`) y persisten al instante.
- **Ejecución de Rutina & Popover Táctil**:
  - Al iniciar una rutina (inmediata o desde una sesión planificada), se carga la lista ordenada por `orden` con sus `herramientas_por_ejercicio`.
  - Tocar cualquier herramienta o el botón de guía técnica del ejercicio abre un popover/sheet accesible (cierre por botón `X`, tecla `Escape` o toque fuera) mostrando condicionalmente la descripción de la herramienta, la descripción del ejercicio y la técnica.
  - Cada cambio en series, repeticiones del último set, pesos (`peso_objetivo_kg`, `peso_inicial_kg`, `peso_final_kg`) y notas se guarda automáticamente en `ejercicios_realizados` para evitar pérdida de progreso si el usuario cambia de app en el celular.
  - Pulsar "Finalizar entrenamiento" actualiza `historial_de_rutinas` con `ejecutada: true`, `fecha_ejecutada` actual y las notas generales de la sesión.
