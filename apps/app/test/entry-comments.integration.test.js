import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { addEntryComment, commentsForExportStatement, readEntryComments } from "../src/entry-comments.js";
import { addParticipant, readLedger, saveEntry } from "../src/ledger.js";
import { createGroupForUser, ensureLocalUser, inviteToGroup, resolveInvitation } from "../src/groups.js";

async function book(prefix) {
  const owner = await ensureLocalUser(env.DB, `${prefix}-owner@example.test`);
  const member = await ensureLocalUser(env.DB, `${prefix}-member@example.test`);
  const group = await createGroupForUser(env.DB, { userId: owner.id, name: prefix });
  const invitation = await inviteToGroup(env.DB, { groupId: group.id, inviterUserId: owner.id, email: member.email });
  await resolveInvitation(env.DB, { invitationId: invitation.id, userId: member.id, email: member.email, accepted: true });
  const extra = await addParticipant(env.DB, { groupId: group.id, userId: owner.id, name: "Sin cuenta" });
  const data = await readLedger(env.DB, { groupId: group.id, userId: owner.id });
  const ownId = data.participants.find(p => p.linkedUserId === owner.id).id;
  const input = { type: "expense", currency: "COP", totalMinor: 10000, description: "Mercado", note: "Nota editable existente", occurredAt: "2026-11-22", cashParties: [{ participantId: ownId, direction: "out", amountMinor: 10000 }], allocations: [{ participantId: ownId, amountMinor: 5000 }, { participantId: extra.id, amountMinor: 5000 }] };
  const entry = await saveEntry(env.DB, { groupId: group.id, userId: owner.id, input, idempotencyKey: crypto.randomUUID() });
  return { owner, member, group, entry, input, ledgerId: data.ledger.id };
}

describe("comentarios de movimientos", () => {
  it("titular e integrante comentan sin cambiar nota, revisión, historia ni saldos", async () => {
    const { owner, member, group, entry, ledgerId } = await book("Comentarios");
    const before = await readLedger(env.DB, { groupId: group.id, userId: owner.id });
    const historyBefore = (await env.DB.prepare("SELECT * FROM entry_revisions WHERE ledger_id = ?").bind(ledgerId).all()).results;
    for (const user of [owner, member]) await addEntryComment(env.DB, { groupId: group.slug, userId: user.id, entryId: entry.id, body: `Aclaración de ${user.displayName}`, idempotencyKey: crypto.randomUUID() });
    const after = await readLedger(env.DB, { groupId: group.id, userId: owner.id });
    expect(after.entries).toEqual(before.entries);
    expect(after.balances).toEqual(before.balances);
    expect(after.ledger.revision).toBe(before.ledger.revision + 2);
    expect((await env.DB.prepare("SELECT * FROM entry_revisions WHERE ledger_id = ?").bind(ledgerId).all()).results).toEqual(historyBefore);
    const comments = await readEntryComments(env.DB, { groupId: group.id, userId: member.id, entryId: entry.id });
    expect(comments.map(c => c.authorUserId)).toEqual([owner.id, member.id]);
    expect(comments.every(c => c.createdAt && c.authorName && c.body)).toBe(true);
    const [exported] = await env.DB.batch([commentsForExportStatement(env.DB, ledgerId)]);
    expect(exported.results).toEqual(expect.arrayContaining(comments));
    expect(Object.keys(exported.results[0]).sort()).toEqual(["authorName", "authorUserId", "body", "createdAt", "entryId", "id"]);
    const events = (await env.DB.prepare("SELECT * FROM ledger_events WHERE ledger_id = ? AND action = 'entry_commented'").bind(ledgerId).all()).results;
    expect(events).toHaveLength(2);
    expect(events.every(e => JSON.parse(e.metadata_json).entryId === entry.id)).toBe(true);
  });

  it("reintentos y doble envío concurrente conservan un solo comentario y evento", async () => {
    const { owner, group, entry, ledgerId } = await book("Reintento");
    const request = { groupId: group.id, userId: owner.id, entryId: entry.id, body: "  Ya está incluido  ", idempotencyKey: crypto.randomUUID() };
    const before = await readLedger(env.DB, { groupId: group.id, userId: owner.id });
    const results = await Promise.all([addEntryComment(env.DB, request), addEntryComment(env.DB, request)]);
    expect(results[0]).toEqual(results[1]);
    expect(await addEntryComment(env.DB, { ...request, body: "Ya está incluido" })).toEqual(results[0]);
    await expect(addEntryComment(env.DB, { ...request, body: "Otro texto" })).rejects.toMatchObject({ status: 409 });
    expect(await readEntryComments(env.DB, request)).toMatchObject([{ body: "Ya está incluido" }]);
    expect((await readLedger(env.DB, request)).ledger.revision).toBe(before.ledger.revision + 1);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM ledger_events WHERE ledger_id = ? AND action = 'entry_commented'").bind(ledgerId).first()).n).toBe(1);
  });

  it("un fallo del batch revierte comentario, clave, evento y revisión", async () => {
    const { owner, group, entry, ledgerId } = await book("Rollback");
    const before = await readLedger(env.DB, { groupId: group.id, userId: owner.id });
    const request = { groupId: group.id, userId: owner.id, entryId: entry.id, body: "No debe quedar a medias", idempotencyKey: crypto.randomUUID() };
    const failing = { prepare: sql => env.DB.prepare(sql), batch: statements => env.DB.batch([...statements, env.DB.prepare("INSERT INTO entry_comments (id) VALUES ('invalid')")]) };
    await expect(addEntryComment(failing, request)).rejects.toThrow();
    expect(await readEntryComments(env.DB, request)).toEqual([]);
    expect((await readLedger(env.DB, request)).ledger.revision).toBe(before.ledger.revision);
    expect(await env.DB.prepare("SELECT * FROM idempotency_keys WHERE ledger_id = ? AND idempotency_key = ?").bind(ledgerId, request.idempotencyKey).first()).toBeNull();
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM ledger_events WHERE ledger_id = ? AND action = 'entry_commented'").bind(ledgerId).first()).n).toBe(0);
    await addEntryComment(env.DB, request);
    expect(await readEntryComments(env.DB, request)).toHaveLength(1);
  });
});
