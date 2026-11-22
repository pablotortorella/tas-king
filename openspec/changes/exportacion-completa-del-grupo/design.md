## Context

Base de implementación: `648850d3e5fb1f7c7b90d0cc7d5014e3e748ea05`. El JSON v3 preservaba movimientos normales e importados publicados, revisiones, eventos y filas de origen, pero omitía identidad del grupo, integrantes, uniones, recategorizaciones y saldos. CSV no tenía nombres. Importación ya usa movimientos normales (`0008`) y retiró tablas anteriores (`0015`). TasKing comparte cuenta/base desde `0013`, con permisos independientes por tablero. Comentarios se incorpora en el change paralelo `comentarios-en-movimientos`; este PR se apila sobre ese cambio.

## Goals / Non-Goals

Una copia de grupo entendible, documentada y fiel a sus saldos, con contenido según rol y auditoría que no modifica el libro. Una descarga separada de datos propios de plataforma, accesible sin aceptar términos nuevos. No restaura/importa archivos, no elimina grupos ni exporta contenido TasKing dentro del grupo/cuenta. No promete escala remota ni teléfono físico sin verificarlos.

## Decisions

### D1. Un JSON completo v4 y un CSV de movimientos

JSON preserva las secciones v3 y añade grupo, integrantes, revisión/autora de descarga, uniones y elementos, recategorizaciones y elementos, comentarios y saldos. CSV sigue una fila por efecto vigente con nombres `participante`/`cargado_por` al final, manteniendo posiciones y protección de fórmulas. No hay varios CSV ni ZIP. La v4 fija cobertura por rol; a partir de este contrato agregados compatibles no suben versión mayor, cambios de significado/quitas sí.

### D2. Una transacción de lectura, incluida autorización

`getLedgerAccess` resuelve el libro inicialmente; un único `db.batch` lee nuevamente membresía/rol y todas las secciones, incluidas partes, revisiones y comentarios. Si ya no hay membresía, no se devuelve archivo. Los SELECTs del batch son una transacción D1: no se mezclan versiones entre movimientos y partes. `assembleLedger` comparte la transformación pura con `readLedger` (sin alterar su API). `ledgerRevision` pertenece al snapshot; se registra esa revisión aunque haya cambios posteriores. No basta leer revisión antes de múltiples consultas independientes.

Referencia técnica consultada: [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch), transacción secuencial con rollback. El test verifica también revocación entre resolución y batch, y corrección concurrente con importes/revisiones/saldos consistentes.

### D3. Permisos y proyección explícita

Cualquier integrante exporta (decisión definitiva de Pablo, 2026-11-02). Solo titular recibe `invitations` y `auditEvents`; miembro omite claves. No cambia el permiso al archivar. Proyecciones excluyen emails estructurados ajenos y de invitados, tokens/hash internos y datos Google/sesiones. Metadata de auditoría usa claves permitidas por acción; acciones futuras no añaden payloads automáticamente.

Esta garantía no elimina emails escritos por usuarios en nombres, notas, comentarios o filas importadas. Se conservan `raw_json`, `snapshot_json` y el contenido aportado para no destruir fidelidad. No se inventan excepciones a privacidad por cómo venga un nombre de fixture. `mis datos` contiene el email propio, invitaciones recibidas sin autor ajeno ni datos de personas del grupo, y solo auditoría propia con proyección segura.

### D4. Visibilidad y operaciones masivas

Reutilizar `VISIBLE_ENTRY_SQL`: un lote no publicado no entrega movimientos, partes, revisiones ni comentarios. Categorías/personas pendientes también quedan fuera. Uniones y recategorizaciones exportan operaciones aplicadas, con sus elementos, sin tokens ni hashes. Importados usan la misma representación que propios, con procedencia e inferencia; no se reintroducen tablas retiradas.

### D5. Comentarios como parte del grupo completo

Contrato con el change paralelo: `commentsForExportStatement(db, ledgerId)` prepara el SELECT de comentarios visibles con `{id, entryId, authorUserId, authorName, body, createdAt}`. Se incorpora a la transacción del export, no se ejecuta una lectura aparte. La lista solo permite agregar y conserva autor por id/nombre visible actual. No modifica el CSV. El change de comentarios es dueño de módulo, rutas y migración0016; exportación posee ensamblado, formato y pruebas de cobertura.

### D6. Auditoría y límite

Rutas autorizan antes de aplicar `MUTATION_RATE_LIMITER` por **userId**, preservando 404 ajeno y login sin sesión. JSON/CSV construyen contenido, escriben `ledger_exported` en plataforma con `{format, ledgerRevision}`, y luego responden. Auditoría fallida no entrega éxito; no usar `recordLedgerChange`, por lo que vistas previas siguen válidas. Evento de la descarga actual queda fuera de su snapshot. Cuenta registra `account_exported` sin grupo. 429/503 conservan mensajes existentes y no-store.

### D7. Pantallas y gate

`/groups/:id/ledger/export` reúne JSON y CSV, enlazada desde movimientos y Administrar grupo. `/perfil` añade datos propios y enlaces por grupo. `/perfil/exportaciones` reúne las mismas descargas en modo lectura y se enlaza desde `/aceptar`: ambas pantallas y descargas tienen exención GET precisa, sin eximir perfil editable. No-store global cubre también redirects/errores de cuenta. Nombres reconocibles: `cuentas-claras-<slug>-<fecha>.<formato>` y `homesuite-mis-datos-<fecha>.json`.

### D8. Cobertura propia de cuenta

Cuenta JSON v1 independiente del formato grupo: cuenta, perfil guardado, membresías/apodos de Cuentas Claras, invitaciones recibidas, aceptaciones y auditoría propia. No contenido financiero ni comentarios ni cuentas ajenas. No es una exportación de todos los productos: TasKing tiene JSON/CSV de tableros desde Tareas y sus permisos por tablero. Las solicitudes más amplias conservan el procedimiento de atención documentado.

### D9. Contrato verificable y fidelidad

`docs/HOMESUITE_CUENTAS_CLARAS_EXPORTACION.md` incluye JSON Schema cerrado para grupo y cuenta, tipos/campos anidados, versiones, unidades, fechas y cálculo. Tests validan documentos reales owner/member/account contra ese bloque, reglas por rol y negativas de tipos/campos adicionales. Fidelidad recalcula desde partes activas con `validateEntryDraft`; redondeo100,00/3, unión, transferencia anulada, anulación y dos monedas con importación deben coincidir exactamente con `balances` y aplicación. Snapshots históricos de revisiones no se normalizan.

## Risks / Trade-offs

El archivo sigue armado en memoria: medición D1 remota ~2500 movimientos y descarga en teléfono físico quedan pendientes, sin límite garantizado inventado. El snapshot reduce N+1 y viajes al binding, pero no demuestra escala ilimitada. El propio evento export está fuera del archivo. Los textos legales preparan versión22/11/2026 con constantes coincidentes; requieren lectura humana y publicación autorizada aparte.

## Migration Plan

Este change no añade migración propia; depende de la migración0016 del change de comentarios en la rama apilada. No se consulta sqlite_master ni se entrega una exportación silenciosamente incompleta si falta esa dependencia. Worker anterior sigue compatible con esquema aditivo de comentarios; eventos nuevos de plataforma son inocuos para rollback. Staging, merge y producción requieren órdenes independientes.

## Open Questions

No quedan decisiones de formato/rol por reabrir. La necesidad de streaming/límite operativo se determina tras medición remota, pendiente de ejecución autorizada. Revisión humana de los textos legales y prueba física siguen pendientes; escribirlos no acredita aprobación.
