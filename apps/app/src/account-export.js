import { projectAuditEvent } from "./ledger-export.js";
import { LedgerError } from "./errors.js";

export async function exportAccount(db, userId) {
  const results = await db.batch([
    db.prepare("SELECT id, email, display_name AS displayName, created_at AS createdAt FROM users WHERE id = ?").bind(userId),
    db.prepare(`SELECT name_source AS nameSource, google_display_name AS googleDisplayName,
      custom_display_name AS customDisplayName, google_picture_url AS googlePictureUrl,
      avatar_mode AS avatarMode, avatar_emoji AS avatarEmoji, avatar_color AS avatarColor,
      created_at AS createdAt, updated_at AS updatedAt FROM user_profiles WHERE user_id = ?`).bind(userId),
    db.prepare(`SELECT g.id AS groupId, g.slug, g.name, m.role, m.joined_at AS joinedAt, m.nickname
      FROM memberships m JOIN groups g ON g.id = m.group_id WHERE m.user_id = ? ORDER BY m.joined_at, g.id`).bind(userId),
    db.prepare(`SELECT i.id, i.group_id AS groupId, i.status, i.invitee_email AS email,
      i.created_at AS createdAt, i.resolved_at AS resolvedAt, i.expires_at AS expiresAt
      FROM invitations i JOIN users u ON u.email = i.invitee_email WHERE u.id = ? ORDER BY i.created_at, i.id`).bind(userId),
    db.prepare(`SELECT document, version, method, accepted_at AS acceptedAt
      FROM legal_acceptances WHERE user_id = ? ORDER BY accepted_at, document, version`).bind(userId),
    // Excluir entity_id: una acción propia puede referirse a la identidad de otra persona.
    db.prepare(`SELECT id, action, entity_type AS entityType, group_id AS groupId,
      metadata_json, created_at AS createdAt FROM platform_audit_events
      WHERE actor_user_id = ? ORDER BY created_at, id`).bind(userId),
  ]);
  const rows = results.map(result => result.results);
  if (!rows[0][0]) throw new LedgerError("Cuenta no encontrada.", 404);
  return { schemaVersion: 1, exportedAt: new Date().toISOString(), account: rows[0][0],
    profile: rows[1][0] ?? null, memberships: rows[2], invitations: rows[3],
    legalAcceptances: rows[4], auditEvents: rows[5].map(projectAuditEvent) };
}

export async function exportableGroups(db, userId) {
  return (await db.prepare(`SELECT g.id, g.slug, g.name, m.role FROM groups g
    JOIN memberships m ON m.group_id = g.id WHERE m.user_id = ? ORDER BY g.name, g.id`).bind(userId).all()).results;
}
