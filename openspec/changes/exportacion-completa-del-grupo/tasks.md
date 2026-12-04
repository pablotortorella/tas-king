## 1. Contrato del formato

- [x] 1.1 Documentar JSON grupo v4 y cuenta v1, secciones/campos/tipos, unidades, cálculo, contenido por rol, cobertura propia y regla de versionado; corregir el «2» de ANALISIS-APLICACION.
- [x] 1.2 Validar documentos reales con JSON Schema del Markdown (owner/member/account), con negativas de campos requeridos, tipos y campos internos adicionales; sin generar el esquema desde la implementación.

## 2. Contenido y snapshot del JSON

- [x] 2.1 Incorporar grupo, integrantes, uniones y elementos, recategorizaciones y elementos, saldos, revisión y actor; conservar datos anteriores e importados como movimientos normales.
- [x] 2.2 Invitaciones sin email y auditoría solo titular, con proyecciones explícitas. Verificar ausencia de contacto estructurado ajeno sin borrar texto aportado/raw import/snapshots.
- [x] 2.3 Leer autorización, revisión y todo el contenido en una transacción D1 batch; verificar revocación entre resolución/snapshot y corrección concurrente sin mezclar versiones.
- [x] 2.4 Incluir comentarios mediante commentsForExportStatement del change paralelo; verificar autores/cuerpo/fecha y exclusión de comentarios de importaciones pendientes.

## 3. Fidelidad

- [x] 3.1 Recalcular desde partes activas del export con dominio: 100,00 / 3, unión, transferencia anulada, anulación, dos monedas e importación; comparar exactamente con balances y aplicación. Alterar importe debe fallar.

## 4. CSV, auditoría y límites

- [x] 4.1 Añadir participante/cargado_por al final preservando columnas, BOM, CRLF y protección de fórmulas/comillas/saltos.
- [x] 4.2 Auditar JSON/CSV en plataforma antes de responder, sin subir revisión; vista previa de importación sigue válida; si falla auditoría no hay descarga exitosa.
- [x] 4.3 Limitar por identidad después de autorizar; verificar 429/503, Retry-After, 404 ajeno y login sin sesión.

## 5. Pantalla y móvil

- [x] 5.1 Crear pantalla de grupo y enlaces desde movimientos/Administrar grupo; nombres con slug/fecha y explicación JSON/CSV.
- [x] 5.2 E2E Chromium 390 px y 1280 px, claro/oscuro: controles ≥44 px, foco, sin desborde, descargas y contenido reales.
- [ ] 5.3 Verificar descarga en teléfono físico y registrar modelo/navegador. Pendiente; emulación no acredita dispositivo real.

## 5b. Mis datos de plataforma

- [x] 5b.1 Implementar descarga privada de cuenta propia, auditoría y límite; sin contenido de grupos/cuentas ajenas/TasKing. Documentar cobertura por producto y exportación de tableros desde Tareas.
- [x] 5b.2 Añadir sección al perfil y pantalla readonly /perfil/exportaciones alcanzable desde /aceptar. Exenciones GET precisas sin eximir perfil editable.
- [x] 5b.3 Verificar schema, invitaciones/aceptaciones propias, metadata segura, acceso con términos pendientes y no-store en 200/303/429/503/500.
- [x] 5b.4 Verificar descarga propia/enlaces y ausencia de overflow en E2E 390 px/escritorio claro/oscuro.

## 6. Textos legales revisables

- [x] 6.1 Preparar términos/privacidad del 22/11/2026 con export grupo/cuenta y comentarios, cobertura por rol/producto, contenido aportado intacto y retención 90 días conservada; sincronizar constantes legal.js.
- [x] 6.2 Tests del sitio evitan reintroducir exportación no disponible y verifican alcance de campos de email/contexto aportado.
- [ ] 6.3 Lectura y aprobación humana de Pablo; publicación solo por orden explícita y protocolo correspondiente. No se declara cumplida por preparar textos.

## 7. Documentación y cierre

- [x] 7.1 Actualizar ficha, ciclo de vida y backlog sin confundir export con eliminación/backup; registrar solo verificaciones en STATUS.
- [ ] 7.2 Medir tamaño/tiempo en D1 remota con ~2500 movimientos y decidir límite/streaming con evidencia. No se ha ejecutado ni se declara garantía remota.
- [ ] 7.3 Completar integración de rama apilada sobre comentarios; validar OpenSpec, suites app unitarias/D1, sitio y E2E afectados de la combinación final; revisar diff y preparar PR sin merge. Verificaciones parciales en STATUS; no archivar mientras queden criterios remotos/físicos pendientes.
