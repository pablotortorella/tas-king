# Exportación de Cuentas Claras y datos de cuenta

Contrato de producto del change `exportacion-completa-del-grupo`. Describe el código de esta rama; no certifica publicación ni revisión legal. Exportar no sustituye los respaldos operativos y la interfaz no permite restaurar estos archivos.

## Grupo: JSON versión 4

`GET /groups/:grupo/ledger/export.json`, sesión y membresía vigentes. Cualquier integrante puede descargar grupos activos o archivados. Una persona ajena recibe 404; sin sesión se pide entrar. Las descargas son privadas, no se almacenan en caché y tienen límite de uso por identidad. Nombre: `cuentas-claras-<slug>-<AAAA-MM-DD>.json`.

El documento conserva las secciones y nombres de la versión 3 y agrega grupo, revisión, autor de la descarga, integrantes, uniones, recategorizaciones, comentarios y saldos. La versión 4 fija este contrato y su cobertura por rol. En adelante quitar campos o cambiar su significado requiere versión mayor nueva; agregar campos es compatible y los lectores deben ignorar los desconocidos.

- `ledger`: libro técnico, moneda predeterminada, archivo, revisión y rol de quien descarga; `group`: identidad del grupo, slug y fechas. `archivedAt` viene del libro: hoy hay uno por grupo.
- `members`: cuentas integrantes, nombres visibles, apodos, roles, fecha de ingreso y persona contable vinculada si existe. `participants`: personas vigentes y unidas (`mergedIntoId`), incluidas personas sin cuenta.
- `categories`: categorías activas, archivadas y fusionadas; `group` dentro de categoría conserva la denominación histórica del agrupador. No incluye categorías de lotes pendientes.
- `entries`: versión vigente de cada movimiento propio o importado publicado, incluido si está anulado, con partes, reparto, efectos, categoría, forma de pago, procedencia e inferencia. Los ids son estables. Las referencias de personas unidas se resuelven a la persona vigente como en pantalla.
- `revisions`: historia inmutable; `snapshot_json` conserva el JSON original de cada revisión (creación, corrección o anulación). Según su fecha contiene los campos disponibles entonces, reparto ingresado, categoría, forma de pago, motivo de anulación, unión o recategorización. No se normaliza ni se reescribe al exportar.
- `events`: actividad del libro con `metadata_json` original; `comments`: lista de comentarios con movimiento, autor, nombre visible actual, cuerpo y fecha. No hay edición ni borrado de comentarios.
- `personMerges` y `recategorizations`: solo operaciones aplicadas con sus elementos. Excluyen tokens y hashes internos de ejecución/reintento.
- `imports`: solo lotes publicados, hash del archivo, nombre, cantidad, resumen, conciliación, supuestos y filas excluidas. Los campos `*_json` son cadenas JSON de la importación. `importSourceRows.raw_json` conserva la fila original; no se elimina texto automáticamente. Los importados son movimientos normales desde `importacion-como-movimientos`; no se usa el modelo retirado de tablas separadas.
- `balances`: dato derivado, por moneda y persona. `ledgerRevision` y todo el contenido se leen en una misma transacción `db.batch`, incluida la autorización y comentarios; una escritura concurrente queda fuera o dentro del snapshot completo. No hay una consulta por movimiento.
- Solo titular recibe `invitations` y `auditEvents`; integrante omite esas claves. Las invitaciones excluyen el email y la auditoría usa una lista permitida de campos de metadata por acción; acciones nuevas no exportan su metadata automáticamente.

La garantía de privacidad excluye campos estructurados de email de cuentas ajenas/invitaciones. No elimina emails ni otros textos escritos en nombres, notas, comentarios o archivos importados: hacerlo alteraría información aportada. No salen sesiones, identidad Google (`sub`), credenciales, tokens de ejecución ni datos de tableros de TasKing.

### Importes y recálculo

Todos los importes son enteros seguros en **unidad menor**, con moneda explícita; nunca sumar monedas distintas. La cantidad de decimales por moneda vive en `CURRENCY_MINOR_UNITS` de `finance.js` (COP/USD/MXN: 2; CLP: 0). Un monto de 10000 USD representa USD 100,00.

Para cada movimiento **activo**, `validateEntryDraft` calcula los efectos desde `cashParties` y `allocations`: gasto = pagado menos asignado; ingreso = asignado menos recibido; transferencia = salida positiva y entrada negativa. Acumular efectos por `currency`/`participantId` y comparar exactamente con `balances`, conservando también ceros presentes. Anulados no aportan saldo. Algunas transferencias anuladas por unión tienen origen/destino ya unidos: no validarlas como activas. Los repartos guardados incluyen el redondeo y no deben dividirse de nuevo.

### CSV

`GET /groups/:grupo/ledger/export.csv` conserva las columnas anteriores y añade nombres al final:

`id,fecha,tipo,descripcion,nota,moneda,total_menor,estado,revision,participante_id,efecto_menor,origen,lote,fila_origen,categoria,forma_pago,participante,cargado_por`.

Una fila por efecto de la versión vigente; efectos de anulados se escriben como cero (algunas transferencias anuladas por unión no tienen efectos). No incluye comentarios ni historia. UTF-8 con BOM, saltos CRLF y campos entre comillas; toda cadena que empiece por espacios y `=`, `+`, `-` o `@` lleva comilla simple para evitar fórmulas. Los nombres corresponden a los visibles actuales. JSON es el formato de cobertura completa.

### Auditoría y límites

Las descargas JSON/CSV registran `ledger_exported`, actor, grupo y `{format, ledgerRevision}` en `platform_audit_events` **después** de generar el contenido y antes de responder. El evento de esa descarga no aparece dentro de su propio snapshot. Si falla la auditoría no se entrega una descarga exitosa. No sube la revisión financiera ni invalida vistas previas. Se aplica `MUTATION_RATE_LIMITER` por identidad, según configuración del entorno; 429 incluye `Retry-After: 60`; binding obligatorio ausente produce 503.

El archivo se arma en memoria, como el export anterior. No se ha medido D1 remota con ~2.500 movimientos ni una descarga en teléfono físico en este cambio. No se declara un máximo garantizado ni aceptación de escala remota; esas verificaciones y la eventual necesidad de streaming siguen pendientes. No usar datos privados de producción como fixture local.

## Datos propios de cuenta: versión 1

`GET /perfil/mis-datos.json`, solo sesión propia, sin aceptar términos nuevos y con el mismo límite/no-store. Registra `account_exported` sin grupo. `schemaVersion: 1` es independiente de la versión del export de grupo. En `/perfil` y `/perfil/exportaciones` hay enlaces a cuenta y grupos; `/aceptar` permite llegar a las descargas.

Incluye cuenta (id, nombre visible, email propio y alta), perfil guardado, membresías de Cuentas Claras con apodo, invitaciones recibidas (email propio), aceptaciones y auditoría donde actuó esa cuenta. Esta última omite ids de entidades que podrían pertenecer a otra persona y usa metadata permitida por acción. No incluye movimientos, comentarios ni nombres de otras personas del grupo. Su perfil puede ser null si aún no fue inicializado.

Este corte cubre **plataforma y membresías de Cuentas Claras**, no todos los datos de todos los productos. El contenido financiero y comentarios se descargan por grupo. Fun TasKing conserva su exportación JSON/CSV desde Tareas y sus permisos por tablero; pertenecer a un grupo no da acceso a sus datos. Para solicitudes de acceso más amplias sigue el procedimiento de `HOMESUITE_SOLICITUDES_DATOS.md`.

## Esquema verificable

El bloque es JSON Schema 2020-12. Los contratos son `$defs.groupExport` y `$defs.accountExport`. Todos los objetos tienen proyección cerrada para detectar campos nuevos sin documentar. Solo `invitations` y `auditEvents` son opcionales en el grupo: son obligatorios para titular y ausentes para integrante; las pruebas verifican además esta regla de rol. Los `*_json` se conservan como strings de JSON histórico y no tienen esquema retroactivo único. Fechas son strings ISO UTC de la aplicación (SQLite `YYYY-MM-DD HH:MM:SS`, exportación `YYYY-MM-DDTHH:mm:ss.sssZ`); fecha de movimiento `YYYY-MM-DD`.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$defs": {
    "cash": {
      "type": "object",
      "properties": {
        "participantId": {
          "type": "string"
        },
        "direction": {
          "enum": [
            "in",
            "out"
          ]
        },
        "amountMinor": {
          "type": "integer"
        }
      },
      "required": [
        "participantId",
        "direction",
        "amountMinor"
      ],
      "additionalProperties": false
    },
    "share": {
      "type": "object",
      "properties": {
        "participantId": {
          "type": "string"
        },
        "amountMinor": {
          "type": "integer"
        }
      },
      "required": [
        "participantId",
        "amountMinor"
      ],
      "additionalProperties": false
    },
    "balance": {
      "type": "object",
      "properties": {
        "currency": {
          "type": "string"
        },
        "participantId": {
          "type": "string"
        },
        "amountMinor": {
          "type": "integer"
        }
      },
      "required": [
        "currency",
        "participantId",
        "amountMinor"
      ],
      "additionalProperties": false
    },
    "category": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "nameKey": {
          "type": "string"
        },
        "group": {
          "type": "string"
        },
        "groupKey": {
          "type": "string"
        },
        "icon": {
          "type": "string"
        },
        "position": {
          "type": "integer"
        },
        "status": {
          "enum": [
            "active",
            "archived"
          ]
        },
        "mergedInto": {
          "type": [
            "string",
            "null"
          ]
        },
        "generic": {
          "type": "boolean"
        }
      },
      "required": [
        "id",
        "name",
        "nameKey",
        "group",
        "groupKey",
        "icon",
        "position",
        "status",
        "mergedInto",
        "generic"
      ],
      "additionalProperties": false
    },
    "categoryInfo": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "group": {
          "type": "string"
        },
        "groupKey": {
          "type": "string"
        },
        "icon": {
          "type": "string"
        },
        "generic": {
          "type": "boolean"
        },
        "archived": {
          "type": "boolean"
        }
      },
      "required": [
        "id",
        "name",
        "group",
        "groupKey",
        "icon",
        "generic",
        "archived"
      ],
      "additionalProperties": false
    },
    "entry": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "type": {
          "enum": [
            "expense",
            "income",
            "transfer"
          ]
        },
        "currency": {
          "type": "string"
        },
        "totalMinor": {
          "type": "integer"
        },
        "description": {
          "type": "string"
        },
        "note": {
          "type": "string"
        },
        "occurredAt": {
          "type": "string"
        },
        "status": {
          "enum": [
            "active",
            "voided"
          ]
        },
        "revision": {
          "type": "integer"
        },
        "createdByUserId": {
          "type": "string"
        },
        "creatorName": {
          "type": "string"
        },
        "cashParties": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/cash"
          }
        },
        "allocations": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/share"
          }
        },
        "effects": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/share"
          }
        },
        "categoryId": {
          "type": [
            "string",
            "null"
          ]
        },
        "categoryInfo": {
          "anyOf": [
            {
              "type": "null"
            },
            {
              "$ref": "#/$defs/categoryInfo"
            }
          ]
        },
        "paymentMethod": {
          "enum": [
            null,
            "cash",
            "debit",
            "credit",
            "transfer",
            "wallet"
          ]
        },
        "importBatchId": {
          "type": [
            "string",
            "null"
          ]
        },
        "sourceRowNumber": {
          "type": [
            "integer",
            "null"
          ]
        },
        "inferred": {
          "type": "boolean"
        }
      },
      "required": [
        "id",
        "type",
        "currency",
        "totalMinor",
        "description",
        "note",
        "occurredAt",
        "status",
        "revision",
        "createdByUserId",
        "creatorName",
        "cashParties",
        "allocations",
        "effects",
        "categoryId",
        "categoryInfo",
        "paymentMethod",
        "importBatchId",
        "sourceRowNumber",
        "inferred"
      ],
      "additionalProperties": false
    },
    "participant": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "displayName": {
          "type": "string"
        },
        "linkedUserId": {
          "type": [
            "string",
            "null"
          ]
        },
        "active": {
          "type": "integer"
        },
        "mergedIntoId": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "id",
        "displayName",
        "linkedUserId",
        "active"
      ],
      "additionalProperties": false
    },
    "comment": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "entryId": {
          "type": "string"
        },
        "authorUserId": {
          "type": "string"
        },
        "authorName": {
          "type": "string"
        },
        "body": {
          "type": "string"
        },
        "createdAt": {
          "type": "string"
        }
      },
      "required": [
        "id",
        "entryId",
        "authorUserId",
        "authorName",
        "body",
        "createdAt"
      ],
      "additionalProperties": false
    },
    "metadata": {
      "type": "object",
      "properties": {
        "revision": {
          "type": "integer"
        },
        "fields": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "empty": {
          "type": "boolean"
        },
        "format": {
          "enum": [
            "json",
            "csv"
          ]
        },
        "ledgerRevision": {
          "type": "integer"
        }
      },
      "required": [],
      "additionalProperties": false
    },
    "audit": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "actorUserId": {
          "type": [
            "string",
            "null"
          ]
        },
        "action": {
          "type": "string"
        },
        "entityType": {
          "type": "string"
        },
        "entityId": {
          "type": "string"
        },
        "metadata": {
          "$ref": "#/$defs/metadata"
        },
        "createdAt": {
          "type": "string"
        }
      },
      "required": [
        "id",
        "actorUserId",
        "action",
        "entityType",
        "entityId",
        "metadata",
        "createdAt"
      ],
      "additionalProperties": false
    },
    "mergeItem": {
      "type": "object",
      "properties": {
        "mergeId": {
          "type": "string"
        },
        "entryId": {
          "type": "string"
        },
        "revision": {
          "type": "integer"
        },
        "kind": {
          "enum": [
            "revised",
            "voided"
          ]
        }
      },
      "required": [
        "mergeId",
        "entryId",
        "revision",
        "kind"
      ],
      "additionalProperties": false
    },
    "merge": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "actorUserId": {
          "type": "string"
        },
        "sourceId": {
          "type": "string"
        },
        "targetId": {
          "type": "string"
        },
        "planned": {
          "type": "integer"
        },
        "changed": {
          "type": "integer"
        },
        "voided": {
          "type": "integer"
        },
        "createdAt": {
          "type": "string"
        },
        "items": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/mergeItem"
          }
        }
      },
      "required": [
        "id",
        "actorUserId",
        "sourceId",
        "targetId",
        "planned",
        "changed",
        "voided",
        "createdAt",
        "items"
      ],
      "additionalProperties": false
    },
    "recatItem": {
      "type": "object",
      "properties": {
        "batchId": {
          "type": "string"
        },
        "entryId": {
          "type": "string"
        },
        "revision": {
          "type": "integer"
        },
        "previousCategoryId": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "batchId",
        "entryId",
        "revision",
        "previousCategoryId"
      ],
      "additionalProperties": false
    },
    "recat": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "actorUserId": {
          "type": "string"
        },
        "kind": {
          "enum": [
            "bulk",
            "quick",
            "undo"
          ]
        },
        "categoryId": {
          "type": [
            "string",
            "null"
          ]
        },
        "planned": {
          "type": "integer"
        },
        "changed": {
          "type": "integer"
        },
        "skipped": {
          "type": "integer"
        },
        "undoOf": {
          "type": [
            "string",
            "null"
          ]
        },
        "undoneAt": {
          "type": [
            "string",
            "null"
          ]
        },
        "createdAt": {
          "type": "string"
        },
        "items": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/recatItem"
          }
        }
      },
      "required": [
        "id",
        "actorUserId",
        "kind",
        "categoryId",
        "planned",
        "changed",
        "skipped",
        "undoOf",
        "undoneAt",
        "createdAt",
        "items"
      ],
      "additionalProperties": false
    },
    "ledger": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "group_id": {
          "type": "string"
        },
        "default_currency": {
          "type": "string"
        },
        "archived_at": {
          "type": [
            "string",
            "null"
          ]
        },
        "revision": {
          "type": "integer"
        },
        "role": {
          "enum": [
            "owner",
            "member"
          ]
        }
      },
      "required": [
        "id",
        "group_id",
        "default_currency",
        "archived_at",
        "revision",
        "role"
      ],
      "additionalProperties": false
    },
    "group": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "slug": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "description": {
          "type": [
            "string",
            "null"
          ]
        },
        "avatarEmoji": {
          "type": [
            "string",
            "null"
          ]
        },
        "avatarColor": {
          "type": [
            "string",
            "null"
          ]
        },
        "createdAt": {
          "type": "string"
        },
        "archivedAt": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "id",
        "slug",
        "name",
        "description",
        "avatarEmoji",
        "avatarColor",
        "createdAt",
        "archivedAt"
      ],
      "additionalProperties": false
    },
    "member": {
      "type": "object",
      "properties": {
        "userId": {
          "type": "string"
        },
        "displayName": {
          "type": "string"
        },
        "role": {
          "enum": [
            "owner",
            "member"
          ]
        },
        "joinedAt": {
          "type": "string"
        },
        "nickname": {
          "type": [
            "string",
            "null"
          ]
        },
        "participantId": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "userId",
        "displayName",
        "role",
        "joinedAt",
        "nickname",
        "participantId"
      ],
      "additionalProperties": false
    },
    "revision": {
      "type": "object",
      "properties": {
        "ledger_id": {
          "type": "string"
        },
        "entry_id": {
          "type": "string"
        },
        "revision": {
          "type": "integer"
        },
        "actor_user_id": {
          "type": "string"
        },
        "action": {
          "enum": [
            "created",
            "revised",
            "voided"
          ]
        },
        "snapshot_json": {
          "type": "string"
        },
        "created_at": {
          "type": "string"
        }
      },
      "required": [
        "ledger_id",
        "entry_id",
        "revision",
        "actor_user_id",
        "action",
        "snapshot_json",
        "created_at"
      ],
      "additionalProperties": false
    },
    "event": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "ledger_id": {
          "type": "string"
        },
        "actor_user_id": {
          "type": [
            "string",
            "null"
          ]
        },
        "action": {
          "type": "string"
        },
        "entity_type": {
          "type": "string"
        },
        "entity_id": {
          "type": "string"
        },
        "metadata_json": {
          "type": "string"
        },
        "created_at": {
          "type": "string"
        }
      },
      "required": [
        "id",
        "ledger_id",
        "actor_user_id",
        "action",
        "entity_type",
        "entity_id",
        "metadata_json",
        "created_at"
      ],
      "additionalProperties": false
    },
    "import": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "source_hash": {
          "type": "string"
        },
        "file_name": {
          "type": "string"
        },
        "imported_count": {
          "type": "integer"
        },
        "source_summary_json": {
          "type": "string"
        },
        "reconciliation_json": {
          "type": "string"
        },
        "assumptions_json": {
          "type": "string"
        },
        "excluded_rows_json": {
          "type": "string"
        },
        "committed_at": {
          "type": "string"
        }
      },
      "required": [
        "id",
        "source_hash",
        "file_name",
        "imported_count",
        "source_summary_json",
        "reconciliation_json",
        "assumptions_json",
        "excluded_rows_json",
        "committed_at"
      ],
      "additionalProperties": false
    },
    "sourceRow": {
      "type": "object",
      "properties": {
        "entry_id": {
          "type": "string"
        },
        "batch_id": {
          "type": "string"
        },
        "source_row_number": {
          "type": "integer"
        },
        "raw_json": {
          "type": "string"
        }
      },
      "required": [
        "entry_id",
        "batch_id",
        "source_row_number",
        "raw_json"
      ],
      "additionalProperties": false
    },
    "invitation": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "status": {
          "enum": [
            "pending",
            "accepted",
            "rejected",
            "canceled",
            "expired"
          ]
        },
        "createdAt": {
          "type": "string"
        },
        "resolvedAt": {
          "type": [
            "string",
            "null"
          ]
        },
        "expiresAt": {
          "type": "string"
        },
        "inviterUserId": {
          "type": "string"
        },
        "targetParticipantId": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "id",
        "status",
        "createdAt",
        "resolvedAt",
        "expiresAt",
        "inviterUserId",
        "targetParticipantId"
      ],
      "additionalProperties": false
    },
    "groupExport": {
      "type": "object",
      "properties": {
        "schemaVersion": {
          "const": 4
        },
        "exportedAt": {
          "type": "string"
        },
        "ledgerRevision": {
          "type": "integer"
        },
        "exportedBy": {
          "type": "object",
          "properties": {
            "userId": {
              "type": "string"
            },
            "role": {
              "enum": [
                "owner",
                "member"
              ]
            }
          },
          "required": [
            "userId",
            "role"
          ],
          "additionalProperties": false
        },
        "group": {
          "$ref": "#/$defs/group"
        },
        "ledger": {
          "$ref": "#/$defs/ledger"
        },
        "members": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/member"
          }
        },
        "participants": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/participant"
          }
        },
        "categories": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/category"
          }
        },
        "entries": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/entry"
          }
        },
        "revisions": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/revision"
          }
        },
        "events": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/event"
          }
        },
        "imports": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/import"
          }
        },
        "importSourceRows": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/sourceRow"
          }
        },
        "personMerges": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/merge"
          }
        },
        "recategorizations": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/recat"
          }
        },
        "balances": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/balance"
          }
        },
        "comments": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/comment"
          }
        },
        "invitations": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/invitation"
          }
        },
        "auditEvents": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/audit"
          }
        }
      },
      "required": [
        "schemaVersion",
        "exportedAt",
        "ledgerRevision",
        "exportedBy",
        "group",
        "ledger",
        "members",
        "participants",
        "categories",
        "entries",
        "revisions",
        "events",
        "imports",
        "importSourceRows",
        "personMerges",
        "recategorizations",
        "balances",
        "comments"
      ],
      "additionalProperties": false
    },
    "ownAudit": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "action": {
          "type": "string"
        },
        "entityType": {
          "type": "string"
        },
        "groupId": {
          "type": [
            "string",
            "null"
          ]
        },
        "metadata": {
          "$ref": "#/$defs/metadata"
        },
        "createdAt": {
          "type": "string"
        }
      },
      "required": [
        "id",
        "action",
        "entityType",
        "groupId",
        "metadata",
        "createdAt"
      ],
      "additionalProperties": false
    },
    "profile": {
      "type": "object",
      "properties": {
        "nameSource": {
          "enum": [
            "google",
            "custom"
          ]
        },
        "googleDisplayName": {
          "type": [
            "string",
            "null"
          ]
        },
        "customDisplayName": {
          "type": [
            "string",
            "null"
          ]
        },
        "googlePictureUrl": {
          "type": [
            "string",
            "null"
          ]
        },
        "avatarMode": {
          "enum": [
            "google",
            "emoji",
            "initial"
          ]
        },
        "avatarEmoji": {
          "type": [
            "string",
            "null"
          ]
        },
        "avatarColor": {
          "type": [
            "string",
            "null"
          ]
        },
        "createdAt": {
          "type": "string"
        },
        "updatedAt": {
          "type": "string"
        }
      },
      "required": [
        "nameSource",
        "googleDisplayName",
        "customDisplayName",
        "googlePictureUrl",
        "avatarMode",
        "avatarEmoji",
        "avatarColor",
        "createdAt",
        "updatedAt"
      ],
      "additionalProperties": false
    },
    "membership": {
      "type": "object",
      "properties": {
        "groupId": {
          "type": "string"
        },
        "slug": {
          "type": "string"
        },
        "name": {
          "type": "string"
        },
        "role": {
          "enum": [
            "owner",
            "member"
          ]
        },
        "joinedAt": {
          "type": "string"
        },
        "nickname": {
          "type": [
            "string",
            "null"
          ]
        }
      },
      "required": [
        "groupId",
        "slug",
        "name",
        "role",
        "joinedAt",
        "nickname"
      ],
      "additionalProperties": false
    },
    "ownInvitation": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "groupId": {
          "type": "string"
        },
        "status": {
          "enum": [
            "pending",
            "accepted",
            "rejected",
            "canceled",
            "expired"
          ]
        },
        "email": {
          "type": "string"
        },
        "createdAt": {
          "type": "string"
        },
        "resolvedAt": {
          "type": [
            "string",
            "null"
          ]
        },
        "expiresAt": {
          "type": "string"
        }
      },
      "required": [
        "id",
        "groupId",
        "status",
        "email",
        "createdAt",
        "resolvedAt",
        "expiresAt"
      ],
      "additionalProperties": false
    },
    "acceptance": {
      "type": "object",
      "properties": {
        "document": {
          "enum": [
            "terms",
            "privacy"
          ]
        },
        "version": {
          "type": "string"
        },
        "method": {
          "enum": [
            "login",
            "gate"
          ]
        },
        "acceptedAt": {
          "type": "string"
        }
      },
      "required": [
        "document",
        "version",
        "method",
        "acceptedAt"
      ],
      "additionalProperties": false
    },
    "accountExport": {
      "type": "object",
      "properties": {
        "schemaVersion": {
          "const": 1
        },
        "exportedAt": {
          "type": "string"
        },
        "account": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "email": {
              "type": "string"
            },
            "displayName": {
              "type": "string"
            },
            "createdAt": {
              "type": "string"
            }
          },
          "required": [
            "id",
            "email",
            "displayName",
            "createdAt"
          ],
          "additionalProperties": false
        },
        "profile": {
          "anyOf": [
            {
              "type": "null"
            },
            {
              "$ref": "#/$defs/profile"
            }
          ]
        },
        "memberships": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/membership"
          }
        },
        "invitations": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/ownInvitation"
          }
        },
        "legalAcceptances": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/acceptance"
          }
        },
        "auditEvents": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/ownAudit"
          }
        }
      },
      "required": [
        "schemaVersion",
        "exportedAt",
        "account",
        "profile",
        "memberships",
        "invitations",
        "legalAcceptances",
        "auditEvents"
      ],
      "additionalProperties": false
    }
  }
}
```
