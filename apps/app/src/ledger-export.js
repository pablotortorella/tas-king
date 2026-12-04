import { assembleLedger, getLedgerAccess, VISIBLE_ENTRY_SQL } from "./ledger.js";
import { CATEGORY_COLUMNS, mapCategoryRow } from "./categories.js";
import { commentsForExportStatement } from "./entry-comments.js";
import { LedgerError } from "./errors.js";
import { createPlatformId } from "./platform.js";

// No I/O entre las lecturas: D1 ejecuta el batch como una transacción. La autorización se vuelve a
// comprobar dentro del snapshot: una membresía revocada tras resolver el id no entrega información.
export async function exportLedger(db, { groupId, userId }) {
  const access = await getLedgerAccess(db, groupId, userId);
  const id = access.id;
  const visible = `SELECT e.id FROM ledger_entries e WHERE e.ledger_id = ? AND ${VISIBLE_ENTRY_SQL}`;
  const queries = [
    db.prepare(`SELECT l.id, l.group_id, l.default_currency, l.archived_at, l.revision, m.role,
      g.name, g.slug, g.description, g.avatar_emoji, g.avatar_color, g.created_at
      FROM expense_ledgers l JOIN groups g ON g.id = l.group_id
      JOIN memberships m ON m.group_id = g.id WHERE l.id = ? AND m.user_id = ?`).bind(id, userId),
    db.prepare(`SELECT id, display_name AS displayName, linked_user_id AS linkedUserId, active,
      merged_into_id AS mergedIntoId FROM ledger_participants WHERE ledger_id = ?
      AND pending_import_batch_id IS NULL ORDER BY created_at, id`).bind(id),
    db.prepare(`SELECT ${CATEGORY_COLUMNS} FROM ledger_categories WHERE ledger_id = ?
      AND pending_import_batch_id IS NULL ORDER BY position, name_key`).bind(id),
    db.prepare(`SELECT e.*, u.display_name AS creator_name FROM ledger_entries e
      JOIN users u ON u.id = e.created_by_user_id WHERE e.ledger_id = ? AND ${VISIBLE_ENTRY_SQL}
      ORDER BY e.occurred_at DESC, e.created_at DESC, e.rowid DESC`).bind(id),
    db.prepare(`SELECT entry_id, participant_id, direction, amount_minor FROM entry_cash_parties
      WHERE ledger_id = ? AND entry_id IN (${visible}) ORDER BY rowid`).bind(id, id),
    db.prepare(`SELECT entry_id, participant_id, amount_minor FROM entry_allocations
      WHERE ledger_id = ? AND entry_id IN (${visible}) ORDER BY rowid`).bind(id, id),
    db.prepare(`SELECT r.ledger_id, r.entry_id, r.revision, r.actor_user_id, r.action, r.snapshot_json, r.created_at
      FROM entry_revisions r JOIN ledger_entries e ON e.ledger_id = r.ledger_id AND e.id = r.entry_id
      WHERE r.ledger_id = ? AND ${VISIBLE_ENTRY_SQL} ORDER BY r.entry_id, r.revision`).bind(id),
    db.prepare(`SELECT id, ledger_id, actor_user_id, action, entity_type, entity_id, metadata_json, created_at
      FROM ledger_events WHERE ledger_id = ? ORDER BY created_at, id`).bind(id),
    db.prepare(`SELECT id, source_hash, file_name, imported_count, source_summary_json,
      reconciliation_json, assumptions_json, excluded_rows_json, committed_at
      FROM splitwise_import_batches WHERE ledger_id = ? AND status = 'committed' ORDER BY committed_at, id`).bind(id),
    db.prepare(`SELECT s.entry_id, s.batch_id, s.source_row_number, s.raw_json FROM import_source_rows s
      JOIN splitwise_import_batches b ON b.id = s.batch_id
      WHERE s.ledger_id = ? AND b.status = 'committed' ORDER BY s.batch_id, s.source_row_number`).bind(id),
    db.prepare(`SELECT m.user_id AS userId, u.display_name AS displayName, m.role, m.joined_at AS joinedAt,
      m.nickname, p.id AS participantId FROM memberships m JOIN users u ON u.id = m.user_id
      LEFT JOIN ledger_participants p ON p.ledger_id = ? AND p.linked_user_id = m.user_id
      AND p.pending_import_batch_id IS NULL AND p.merged_into_id IS NULL
      WHERE m.group_id = ? ORDER BY m.joined_at, m.user_id`).bind(id, access.group_id),
    db.prepare(`SELECT id, actor_user_id AS actorUserId, source_id AS sourceId, target_id AS targetId,
      planned, changed, voided, created_at AS createdAt FROM person_merges
      WHERE ledger_id = ? AND status = 'applied' ORDER BY created_at, id`).bind(id),
    db.prepare(`SELECT i.merge_id AS mergeId, i.entry_id AS entryId, i.revision, i.kind
      FROM person_merge_items i JOIN person_merges b ON b.ledger_id = i.ledger_id AND b.id = i.merge_id
      WHERE i.ledger_id = ? AND b.status = 'applied' AND i.entry_id IN (${visible})
      ORDER BY i.merge_id, i.entry_id`).bind(id, id),
    db.prepare(`SELECT id, actor_user_id AS actorUserId, kind, category_id AS categoryId, planned, changed,
      skipped, undo_of AS undoOf, undone_at AS undoneAt, created_at AS createdAt
      FROM recategorization_batches WHERE ledger_id = ? AND status = 'applied' ORDER BY created_at, id`).bind(id),
    db.prepare(`SELECT i.batch_id AS batchId, i.entry_id AS entryId, i.revision, i.previous_category_id AS previousCategoryId
      FROM recategorization_items i JOIN recategorization_batches b ON b.ledger_id = i.ledger_id AND b.id = i.batch_id
      WHERE i.ledger_id = ? AND b.status = 'applied' AND i.entry_id IN (${visible})
      ORDER BY i.batch_id, i.entry_id`).bind(id, id),
    db.prepare(`SELECT id, status, created_at AS createdAt, resolved_at AS resolvedAt, expires_at AS expiresAt,
      inviter_user_id AS inviterUserId, target_participant_id AS targetParticipantId
      FROM invitations WHERE group_id = ? AND EXISTS
      (SELECT 1 FROM memberships WHERE group_id = ? AND user_id = ? AND role = 'owner') ORDER BY created_at, id`).bind(access.group_id, access.group_id, userId),
    db.prepare(`SELECT id, actor_user_id AS actorUserId, action, entity_type AS entityType,
      entity_id AS entityId, metadata_json, created_at AS createdAt FROM platform_audit_events
      WHERE group_id = ? AND EXISTS (SELECT 1 FROM memberships WHERE group_id = ? AND user_id = ? AND role = 'owner')
      ORDER BY created_at, id`).bind(access.group_id, access.group_id, userId),
    commentsForExportStatement(db, id),
  ];
  const rows = (await db.batch(queries)).map(result => result.results);
  const row = rows[0][0];
  if (!row) throw new LedgerError("No tenés acceso a este grupo.", 404);
  const ledger = { id: row.id, group_id: row.group_id, default_currency: row.default_currency,
    archived_at: row.archived_at, revision: row.revision, role: row.role };
  const participants = rows[1].filter(person => !person.mergedIntoId).map(({ mergedIntoId, ...person }) => person);
  const mergedParticipants = rows[1].filter(person => person.mergedIntoId);
  const data = assembleLedger({ ledger, participants, mergedParticipants, categories: rows[2].map(mapCategoryRow),
    entryRows: rows[3], cashRows: rows[4], allocationRows: rows[5] });
  const withItems = (batches, items, key) => {
    const byBatch = new Map();
    for (const item of items) { if (!byBatch.has(item[key])) byBatch.set(item[key], []); byBatch.get(item[key]).push(item); }
    return batches.map(batch => ({ ...batch, items: byBatch.get(batch.id) ?? [] }));
  };
  return {
    schemaVersion: 4, exportedAt: new Date().toISOString(), ledgerRevision: ledger.revision,
    exportedBy: { userId, role: row.role },
    group: { id: row.group_id, slug: row.slug, name: row.name, description: row.description,
      avatarEmoji: row.avatar_emoji, avatarColor: row.avatar_color, createdAt: row.created_at, archivedAt: row.archived_at },
    ledger, members: rows[10], participants: [...participants, ...mergedParticipants], categories: data.categories,
    entries: data.entries, revisions: rows[6], events: rows[7], imports: rows[8], importSourceRows: rows[9],
    personMerges: withItems(rows[11], rows[12], "mergeId"),
    recategorizations: withItems(rows[13], rows[14], "batchId"), balances: data.balances, comments: rows[17],
    ...(row.role === "owner" ? { invitations: rows[15], auditEvents: rows[16].map(projectAuditEvent) } : {}),
  };
}

// Metadata permitida por acción: eventos futuros no incorporan contactos u otros payloads automáticamente.
const AUDIT_FIELDS = Object.freeze({
  profile_updated: ["revision", "fields"], nickname_updated: ["revision", "empty"],
  ledger_exported: ["format", "ledgerRevision"], account_exported: ["format"],
});
export function projectAuditEvent({ metadata_json, ...row }) {
  const metadata = JSON.parse(metadata_json);
  return { ...row, metadata: Object.fromEntries((AUDIT_FIELDS[row.action] ?? [])
    .filter(key => Object.hasOwn(metadata, key)).map(key => [key, metadata[key]])) };
}

export async function recordExport(db, { userId, groupId = null, format, ledgerRevision }) {
  await db.prepare(`INSERT INTO platform_audit_events
    (id, actor_user_id, group_id, action, entity_type, entity_id, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(createPlatformId("audit"), userId, groupId, groupId ? "ledger_exported" : "account_exported",
      groupId ? "group" : "user", groupId ?? userId,
      JSON.stringify(groupId ? { format, ledgerRevision } : { format })).run();
}
