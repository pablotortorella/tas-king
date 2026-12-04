import { LedgerError } from "./errors.js";
import { sha256Hex } from "./hash.js";
import { getLedgerAccess, VISIBLE_ENTRY_SQL } from "./ledger.js";
import { recordLedgerChange } from "./ledger-events.js";
import { createPlatformId } from "./platform.js";

export const COMMENT_MAX_LENGTH = 1000;

const COMMENT_COLUMNS = "c.id, c.entry_id AS entryId, c.author_user_id AS authorUserId, u.display_name AS authorName, c.body, c.created_at AS createdAt";
const COMMENT_FROM = "FROM entry_comments c JOIN users u ON u.id = c.author_user_id JOIN ledger_entries e ON e.ledger_id = c.ledger_id AND e.id = c.entry_id";

// Lectores internos: el llamador ya autorizó el libro. La sentencia permite incluir los comentarios en el mismo batch
// de exportación; leerlos después por separado no representaría la misma versión del libro.
export function commentsForExportStatement(db, ledgerId) {
  return db.prepare(`SELECT ${COMMENT_COLUMNS} ${COMMENT_FROM} WHERE c.ledger_id = ? AND ${VISIBLE_ENTRY_SQL} ORDER BY c.created_at, c.id`).bind(ledgerId);
}

export async function commentsForExport(db, ledgerId) {
  return (await commentsForExportStatement(db, ledgerId).all()).results;
}

export async function commentsForEntry(db, ledgerId, entryId) {
  return (await db.prepare(`SELECT ${COMMENT_COLUMNS} ${COMMENT_FROM} WHERE c.ledger_id = ? AND c.entry_id = ? AND ${VISIBLE_ENTRY_SQL} ORDER BY c.created_at, c.rowid`).bind(ledgerId, entryId).all()).results;
}

async function commentTarget(db, { groupId, userId, entryId, writable = false }) {
  const ledger = await getLedgerAccess(db, groupId, userId);
  if (writable && ledger.archived_at) throw new LedgerError("El grupo está archivado.", 409);
  const entry = await db.prepare(`SELECT e.id FROM ledger_entries e WHERE e.ledger_id = ? AND e.id = ? AND ${VISIBLE_ENTRY_SQL}`).bind(ledger.id, entryId).first();
  if (!entry) throw new LedgerError("Movimiento no encontrado.", 404);
  return ledger;
}

export async function readEntryComments(db, { groupId, userId, entryId }) {
  const ledger = await commentTarget(db, { groupId, userId, entryId });
  return commentsForEntry(db, ledger.id, entryId);
}

function replayResult(existing, hash) {
  if (existing.request_hash !== hash) throw new LedgerError("Esta solicitud ya fue usada con otros datos.", 409);
  return JSON.parse(existing.response_json);
}

export async function addEntryComment(db, { groupId, userId, entryId, body, idempotencyKey }) {
  const ledger = await commentTarget(db, { groupId, userId, entryId, writable: true });
  const cleanBody = typeof body === "string" ? body.trim() : "";
  if (!cleanBody) throw new LedgerError("Escribí un comentario.");
  if (cleanBody.length > COMMENT_MAX_LENGTH) throw new LedgerError(`El comentario no puede superar los ${COMMENT_MAX_LENGTH} caracteres.`);
  if (typeof idempotencyKey !== "string" || idempotencyKey.length < 16 || idempotencyKey.length > 200) throw new LedgerError("Recargá la página y volvé a intentar.");
  const hash = await sha256Hex(JSON.stringify({ action: "entry_commented", entryId, body: cleanBody }));
  const replay = () => db.prepare("SELECT request_hash, response_json FROM idempotency_keys WHERE ledger_id = ? AND actor_user_id = ? AND idempotency_key = ?").bind(ledger.id, userId, idempotencyKey).first();
  const existing = await replay();
  if (existing) return replayResult(existing, hash);

  const response = { id: createPlatformId("comment"), entryId };
  try {
    await db.batch([
      db.prepare("INSERT INTO idempotency_keys (ledger_id, actor_user_id, idempotency_key, request_hash, response_json) VALUES (?, ?, ?, ?, ?)").bind(ledger.id, userId, idempotencyKey, hash, JSON.stringify(response)),
      // La subconsulta revalida archivo, membresía y visibilidad dentro del batch. Si cambiaron, el NULL viola entry_id
      // NOT NULL y revierte todo, incluida la clave y la auditoría; no puede quedar una escritura parcial.
      db.prepare(`INSERT INTO entry_comments (id, ledger_id, entry_id, author_user_id, body) VALUES (?, ?, (SELECT e.id FROM ledger_entries e JOIN expense_ledgers l ON l.id = e.ledger_id JOIN memberships m ON m.group_id = l.group_id WHERE e.ledger_id = ? AND e.id = ? AND m.user_id = ? AND l.archived_at IS NULL AND ${VISIBLE_ENTRY_SQL}), ?, ?)`)
        .bind(response.id, ledger.id, ledger.id, entryId, userId, userId, cleanBody),
      ...recordLedgerChange(db, { ledgerId: ledger.id, userId, action: "entry_commented", entityType: "entry_comment", entityId: response.id, metadata: { entryId } }),
    ]);
    return response;
  } catch (error) {
    const saved = await replay();
    if (saved) return replayResult(saved, hash);
    await commentTarget(db, { groupId, userId, entryId, writable: true });
    throw error;
  }
}
