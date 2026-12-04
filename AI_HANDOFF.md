# AI_HANDOFF

Sólo lo que no vive en un PR. **Los PRs abiertos en GitHub son la lista de trabajo
pendiente**; consultarlos primero. Formato, ciclo y cómo encontrar trabajo de otras
sesiones: [método](docs/homesuite/METODO.md#retomar-trabajo-de-otra-sesión).
Al retomar, verificar cada estado antes de actuar. Lo terminado sale de aquí: su
registro está en [STATUS](docs/STATUS.md) y en el PR. Historia anterior al
2026-11-12: [historial](AI_HANDOFF_HISTORIAL.md) (no se lee al inicio).

<!-- BEGIN TASKING PWA HANDOFF -->
## Para Claude Code: TasKing y PWA (actualizado 2026-11-10)

Pedido de Pablo: incorporar TasKing a las tareas PWA que desarrollas. PR #145 ya está integrado en `main` (`74c614ca30697e397a11efa562fa26fb52f952ac`); CI verde y árbol idéntico a `b5383a4`. **Antes de publicar otra rama PWA, parte de una base que incluya este commit**, porque una versión anterior puede volver a servir `/tareas` desde el puente de mudanza.

Recorridos: `/tareas`, API `/api/tareas/*`, subida `POST /api/tareas/cards/:id/attachments`, descarga protegida `/tareas/adjuntos/:key` y favoritos `?card`. Mantener un único manifiesto, SW e iconos de instalación HomeSuite, con favicon de corona por página de Tareas. No cachear HTML autenticado, API, datos ni adjuntos privados. La PWA de HomeSuite sigue bajo tu responsabilidad; el dock continúa separado y fuera de este trabajo.

**Estado publicado:** staging app `4be48cd6`, puente `5bd7074e`, sitio `203b9118`; coherencia 29/29. Producción app `f1e79b44-ce94-414e-8f51-6c7afa07aaca`, puente `06338b44-3447-441f-94bd-2b4729621bd1`, sitio `d268396c-8666-4f06-afcd-5dea42e25cdf`; corte `source=moved`, `destination=active`, cero leases. Se trasladaron 14 tablas, 12 tableros, 101 tarjetas y 5 archivos (manifiesto `985b55cfae3d785f5041b6803002d38f525774903825f4739e3f18573ff573b2`); los backups de producción pre y post se restauraron correctamente. Coherencia de producción: 30/30. Pablo autorizó y se ejecutó esta publicación. **Smoke real de producción confirmado por Pablo el 2026-11-10:** aviso antiguo → Ir a HomeSuite → Google habitual → tableros → edición → adjunto → salir/reingresar; respondió «Sí, todo funciona». No informó navegador ni dispositivo. Los cinco secretos heredados fueron retirados de cada puente TasKing tras comprobar su inventario y ausencia de uso; ambos puentes quedan sin secretos.

**Pruebas PWA y límites:** los E2E cubren PWA instalada antes de entrar a Tareas y retorno sin red (Chromium 79/79; Firefox 77 aprobados y 2 omisiones por emulación). Siguen pendientes ensayos físicos de instalación/actualización en Android/iPhone, Google dentro de la app instalada, cambio de cuenta, deep links/descargas y logout/revocación en dispositivos reales. Pablo confirmó dos cuentas Google en staging; la segunda fue «OK en staging». Invitación, revocación y aislamiento tienen cobertura automatizada; no atribuirles un ensayo manual específico: el smoke real confirmado en producción cubre sólo el recorrido descrito arriba. Ver [STATUS](docs/STATUS.md) y [verificación](docs/tasking/VERIFICACION.md). El change OpenSpec sigue abierto para criterios operativos restantes; no asumir que está archivado.
<!-- END TASKING PWA HANDOFF -->

## Abiertos

Relevamiento del 2026-12-01, revisado el 2026-12-04, ordenado por cercanía al cierre.
Para retomar, ir de a un punto. Los temas 1 a 3 se trabajan en la página «Mesa de cierre»
(<https://claude.ai/artifact/9577MqtkitY27fHJwYAuSC>): las respuestas de Pablo se leen
de su base (colección `respuestas`).

### 1. Cerca de cerrarse

#### 1a. Consola de administración
- **Qué:** PR #173, rama `feature/consola-administracion`, change
  `consola-administracion-homesuite` (26 de 31 tareas). Migración `0017`.
- **Hecho el 2026-12-04** (respuestas de Pablo en la página «Mesa de cierre»,
  <https://claude.ai/artifact/9577MqtkitY27fHJwYAuSC>): aprobó sin cambios las cuatro
  secciones del texto de privacidad, ya aplicadas en `privacidad.html` (#173); la versión
  rige al publicarse (D12), y sale **junto con la de Codex** (#179) en una sola versión.
- **Falta:**
  - 9.1: que Pablo apruebe el texto que agrega #179 y fijar la fecha conjunta en
    `privacidad.html`, `terminos.html` y `legal.js`;
  - diseño: Pablo pidió una consola más liviana, con una letra menos cargada que la de
    HomeSuite; elige entre tres direcciones en la mesa y se aplica antes de 10.2;
  - 10.2: su OK en local (`npm run dev:consola`, puerto 8795) con el diseño nuevo;
  - 10.3 staging y 10.4 producción, cada una con su orden; 10.5 archivar.
- **Cuidado:** migraciones `0016` (#179) y `0017` (#173): integrar #179 primero. En la
  interfaz se dice «acceso total», no «dueño». La rama local de la consola estaba
  rebasada sobre `main` sin subir; quedó como `backup/consola-rebase-local` y la rama
  volvió a la de GitHub.
- **Fecha:** 2026-12-04.

#### 1b. Textos legales: verificaciones y tareas de Pablo
- **Qué:** change `politica-y-aceptacion` (31 de 37). Publicado el 2026-11-19 con la
  puerta `LEGAL_GATE` encendida (versiones en [STATUS](docs/STATUS.md)).
- **Falta (Pablo):**
  - 8.2: anotar el modelo y el navegador del teléfono con el que entró y aceptó el
    2026-11-20;
  - 6.2: aceptar los DPA de Cloudflare y GitHub y anotar fecha y versión en
    [encargados](docs/HOMESUITE_ENCARGADOS.md);
  - 5.3: crear la planilla privada de [solicitudes](docs/HOMESUITE_SOLICITUDES_DATOS.md)
    y probarla con un caso ficticio;
  - revisar [`scripts/festivos-colombia.json`](scripts/festivos-colombia.json);
  - las decisiones abiertas de [`tasks.md`](openspec/changes/politica-y-aceptacion/tasks.md).
- **Quedaron en el backlog:** aceptación con casilla y aviso de cambios fuera de la
  app (prioridad 1); eliminar la copia congelada del Fun TasKing original, con la
  política en el mismo PR; analizar si el respaldo permite volver a aplicar las
  supresiones.
- **Cuidado:** si la puerta falla, se apaga con `"LEGAL_GATE": "off"` en
  `apps/app/wrangler.jsonc` (producción) y publicando la app. En CI,
  `checklists.spec.js` y `card-mutation-performance.spec.js` de Tareas son inestables.
- **Fecha:** 2026-12-04.

#### 1c. Alertas mínimas: checklist de vigilancia
- **Qué:** change `alertas-minimas-homesuite` (6 de 17). Los workflows programados
  corren desde el 2026-11-13 (salud cada 30 minutos, antigüedad del respaldo y
  revisión semanal); tareas revisadas el 2026-11-21 (#168).
- **Falta (Pablo):** el checklist de [vigilancia](docs/HOMESUITE_VIGILANCIA.md): la
  etiqueta `alerta-operativa`, los ensayos `simulate`, que lleguen los avisos por
  correo y en la app, y las notificaciones de Cloudflare. Además, la segunda semana
  de registro y el punto 9 de la revisión semanal, que espera a `eliminacion-de-grupos`.
- **Cuidado:** hasta completar el checklist, los avisos no se dan por aceptados.
- **Fecha:** 2026-12-04.

### 2. Exportación de Codex
- **Qué:** PR #179 (`codex/exportacion-completa`, que incluye los comentarios en
  movimientos de `codex/comentarios-movimientos`). Subido el 2026-12-04 por decisión de
  Pablo («juntar»), sin cambiar los commits de Codex. Sin conflictos con `main` ni con #173.
- **Falta:** revisión del código y de su texto legal; después, la fecha conjunta (1a).
- **Cuidado:** `codex/comentarios-movimientos` queda contenida en #179; no borrarla
  hasta integrar #179.
- **Fecha:** 2026-12-04.

### 3. Decisiones que esperan a Pablo
- **Qué:** decisiones sin PR, una por vez y con recomendación.
- **Falta (Pablo):**
  - **Proveedor de correo** (prioridad 3 del [backlog](docs/PRODUCT_BACKLOG.md)): leer
    el [análisis de Brevo y Resend](docs/HOMESUITE_CORREO_PROVEEDORES.md) y elegir. Se
    inclina por un plan gratuito; la recomendación es Resend.
  - **`perfil-compartido-homesuite`** (7 de 20, sin cambios desde el 2026-10-26):
    retomarlo, o cerrar el primer corte y pasar lo que falta a un change nuevo.
  - **Criterio para changes nuevos** (propuesto el 2026-11-17, sin decidir): no abrir
    uno hasta cerrar alguno de los abiertos.
  - **Pendientes de sesiones viejas** que el repo no registra: rotar el secreto de
    Google (estuvo un rato en GitHub con otro nombre, 2026-10-27); revocar el token de
    Cloudflare cargado como secreto de red del entorno en la nube «tas-king»
    (2026-11-09; no sirve para publicar por el proxy); decidir cómo publica Claude sin
    la consola de Pablo (propuesta: workflow de GitHub Actions con disparo manual).
  - **Página «Sin conexión» propia de `/tareas`** (opcional): hoy cae en la genérica;
    sólo si Pablo la quiere. Ver [plataforma](docs/productos/PLATAFORMA.md#app-instalable).
- **Cuidado:** según cada respuesta, cerrar el asunto o pasarlo al backlog.
- **Fecha:** 2026-12-04.

### 4. Verificaciones en dispositivos reales
- **Qué:** tabla «Verificaciones manuales pendientes» del
  [backlog](docs/PRODUCT_BACKLOG.md#-verificaciones-manuales-pendientes-de-changes-archivados).
- **Falta:**
  - **iPhone:** la PWA (`pwa-instalable` 8.3, se la pide Pablo a Lucio u otra persona
    con iPhone) y Remanso (`remanso-meditacion` 7.5, también en Android);
  - **Jardín Zen:** que Pablo informe dispositivo y navegador y acepte la beta;
  - **Staging:** unir las dos personas duplicadas del caso real (`personas-del-grupo`
    7.3) y recorrer la forma de pago (`forma-de-pago` 3.3).
- **Cuidado:** si la PWA falla en iOS, se apaga publicando con `--var PWA_SW:off`.
  Android y escritorio ya los probó Pablo (2026-11-22).
- **Fecha:** 2026-12-04.

### 5. Changes propuestos sin empezar
- **Qué:** `baja-de-cuenta-homesuite`, `eliminacion-de-grupos`,
  `exportacion-completa-del-grupo` (ver punto 2), `colaboracion-y-exportacion-del-libro`,
  `libro-y-saldos-cuentas-claras` y `salir-y-quitar-integrantes`, todos en 0; y
  `remanso-sonidos-naturales` (1 de 55, con las tareas 6.6 y 9.4 que vinieron de
  `pwa-instalable`).
- **Falta:** que Pablo elija cuál sigue, una vez decidido el criterio del punto 3.
- **Cuidado:** aparte está `estandar-pruebas-escenarios` (estándar de pruebas por
  escenarios y suite `e2e/escenarios/`), con propuesta y diseño pero sin `tasks.md`:
  decidir si se completa o se descarta.
- **Fecha:** 2026-12-04.

### 6. Ramas viejas para limpiar
- **Qué:** `docs/privacidad-copia-app` (1 commit del 2026-11-09, 101 detrás de `main`;
  está también en GitHub) y `docs/pwa-prueba-iphone` (5 commits, el último del
  2026-11-10; sólo local).
- **Falta:** revisar si les queda algo útil que no esté en `main`; si no, que Pablo
  autorice borrarlas.
- **Cuidado:** `docs/pwa-prueba-iphone` no tiene copia en GitHub: borrarla es
  definitivo.
- **Fecha:** 2026-12-04.
