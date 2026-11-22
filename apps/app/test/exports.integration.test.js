import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { app } from "../src/index.js";
import { addParticipant, exportLedger, readLedger, saveEntry, voidEntry } from "../src/ledger.js";
import { exportAccount } from "../src/account-export.js";
import { addEntryComment } from "../src/entry-comments.js";
import { applyMerge } from "../src/people.js";
import { applyRecategorization } from "../src/recategorize.js";
import { validateEntryDraft } from "../src/finance.js";
import { createSession } from "../src/sessions.js";
import { createGroupForUser, ensureLocalUser, inviteToGroup, resolveInvitation } from "../src/groups.js";
import { createImportPreview, reviewImportPreview, confirmImportPreview, loadImportChunk } from "../src/splitwise-import.js";
import { recordAcceptances, requiredVersions } from "../src/legal.js";
import { validateExport } from "./helpers/export-contract.js";

const secret = "export-test-".repeat(4);
const key = () => crypto.randomUUID();
const as = (t, user = t.owner) => ({ groupId: t.group.id, userId: user.id });
const contract = () => JSON.parse(env.TEST_EXPORT_SCHEMA);
async function team() {
  const suffix = key();
  const owner = await ensureLocalUser(env.DB, `export-owner-${suffix}@example.test`);
  const member = await ensureLocalUser(env.DB, `export-member-${suffix}@example.test`);
  const outsider = await ensureLocalUser(env.DB, `export-outsider-${suffix}@example.test`);
  await env.DB.prepare("UPDATE users SET display_name = 'Ana' WHERE id = ?").bind(owner.id).run();
  await env.DB.prepare("UPDATE users SET display_name = 'Beto' WHERE id = ?").bind(member.id).run();
  const group = await createGroupForUser(env.DB, { userId: owner.id, name: "Viaje exportación" });
  const invitation = await inviteToGroup(env.DB, { groupId: group.id, inviterUserId: owner.id, email: member.email });
  await resolveInvitation(env.DB, { invitationId: invitation.id, userId: member.id, email: member.email, accepted: true });
  const extra = await addParticipant(env.DB, { groupId: group.id, userId: owner.id, name: "Caro" });
  const data = await readLedger(env.DB, { groupId: group.id, userId: owner.id });
  return { owner, member, outsider, group, ledger: data.ledger,
    a: data.participants.find(p => p.linkedUserId === owner.id).id,
    b: data.participants.find(p => p.linkedUserId === member.id).id, c: extra.id, categories: data.categories };
}
async function session(user) {
  const value = await createSession(env.DB, { userId: user.id, secret });
  return `__Host-homesuite_session=${encodeURIComponent(value.token)}`;
}
const get = (path, cookie, extra = {}) => app.request(`https://app.test${path}`, { headers: cookie ? { Cookie: cookie } : {} }, { ...env, SESSION_SECRET: secret, ...extra });
const expense = (t, overrides = {}) => ({ type: "expense", currency: "USD", totalMinor: 10000,
  description: "Cena de tres", note: "dato escrito contacto@example.test", occurredAt: "2026-11-22",
  cashParties: [{ participantId: t.a, direction: "out", amountMinor: 10000 }],
  allocations: [{ participantId: t.a, amountMinor: 3334 }, { participantId: t.b, amountMinor: 3333 }, { participantId: t.c, amountMinor: 3333 }], ...overrides });
const save = (t, input) => saveEntry(env.DB, { ...as(t), input, idempotencyKey: key() });
async function imported(t, pending = false) {
  const csv = `Fecha,Descripción,Categoría,Coste,Moneda,Ana,Beto\n2026-11-19,${pending ? "Oculto" : "Importado"},Comida,10.00,COP,5.00,-5.00\n`
    + (pending ? "2026-11-19,Oculto segundo,Comida,10.00,COP,5.00,-5.00\n" : "");
  const preview = await createImportPreview(env.DB, { ...as(t), fileName: "sintetico.csv", csvText: csv });
  await reviewImportPreview(env.DB, { ...as(t), previewId: preview.previewId, mapping: [t.a, t.b] });
  const id = await confirmImportPreview(env.DB, { ...as(t), previewId: preview.previewId, acknowledgeDifference: true });
  if (pending) {
    await loadImportChunk(env.DB, { ...as(t), batchId: id, chunk: 1 });
    const entry = await env.DB.prepare("SELECT id FROM ledger_entries WHERE import_batch_id = ?").bind(id).first();
    await env.DB.prepare("INSERT INTO entry_comments (ledger_id, id, entry_id, author_user_id, body) VALUES (?, ?, ?, ?, ?)").bind(t.ledger.id, key(), entry.id, t.owner.id, "Comentario oculto").run();
    return id;
  }
  await loadImportChunk(env.DB, { ...as(t), batchId: id });
  return id;
}
function recalculate(data) {
  const balances = new Map();
  const ids = data.participants.filter(p => !p.mergedIntoId).map(p => p.id);
  for (const entry of data.entries.filter(entry => entry.status === "active")) {
    for (const effect of validateEntryDraft(entry, ids).effects) {
      const id = `${entry.currency}:${effect.participantId}`;
      balances.set(id, (balances.get(id) ?? 0) + effect.amountMinor);
    }
  }
  return [...balances].map(([id, amountMinor]) => { const [currency, participantId] = id.split(":"); return { currency, participantId, amountMinor }; }).sort((a, b) => `${a.currency}:${a.participantId}`.localeCompare(`${b.currency}:${b.participantId}`));
}
const sorted = balances => [...balances].sort((a, b) => `${a.currency}:${a.participantId}`.localeCompare(`${b.currency}:${b.participantId}`));

describe("exportación completa del grupo", () => {
  it("documenta contenido real, conserva historia y reproduce saldos con redondeo, unión, anulados e importación", async () => {
    const t = await team();
    const e = await save(t, { ...expense(t), split: { method: "equal", beneficiaries: [t.a, t.b, t.c], inputs: {} } });
    const transfer = await save(t, { type: "transfer", currency: "USD", totalMinor: 10, description: "Entre personas", note: "", occurredAt: "2026-11-20",
      cashParties: [{ participantId: t.c, direction: "out", amountMinor: 10 }, { participantId: t.b, direction: "in", amountMinor: 10 }], allocations: [] });
    const canceled = await save(t, expense(t, { description: "Anulado" }));
    await voidEntry(env.DB, { ...as(t), entryId: canceled.id, expectedRevision: 1, idempotencyKey: key() });
    await imported(t);
    await applyRecategorization(env.DB, { ...as(t), criteria: { ids: [e.id] }, categoryId: t.categories[0].id, key: key() });
    await applyMerge(env.DB, { ...as(t), sourceId: t.c, targetId: t.b, key: key() });
    await addEntryComment(env.DB, { ...as(t, t.member), entryId: e.id, body: "Confirmado contacto@example.test", idempotencyKey: key() });
    const data = await exportLedger(env.DB, as(t));
    expect(validateExport(contract(), "groupExport", data)).toEqual([]);
    expect(data.schemaVersion).toBe(4);
    expect(data.group.name).toBe("Viaje exportación");
    expect(data.members).toHaveLength(2);
    expect(data.personMerges[0].items.length).toBeGreaterThan(0);
    expect(data.recategorizations[0].items[0].entryId).toBe(e.id);
    expect(data.entries.find(row => row.id === transfer.id).status).toBe("voided");
    expect(data.comments[0]).toMatchObject({ entryId: e.id, authorUserId: t.member.id, authorName: "Beto", body: "Confirmado contacto@example.test" });
    expect(recalculate(data)).toEqual(sorted(data.balances));
    expect(sorted(data.balances)).toEqual(sorted((await readLedger(env.DB, as(t))).balances));
    const changed = structuredClone(data); changed.entries.find(row => row.status === "active").cashParties[0].amountMinor += 1;
    expect(() => recalculate(changed)).toThrow();
    const undocumented = structuredClone(data); undocumented.comments[0].token = "interno";
    expect(validateExport(contract(), "groupExport", undocumented)).not.toEqual([]);
    expect(JSON.stringify(data)).toContain("contacto@example.test"); // texto aportado se conserva
    expect(JSON.stringify(data)).not.toContain(t.member.email);
    expect(JSON.stringify(data)).not.toContain("request_hash");
    expect(JSON.stringify(data)).not.toContain('"token"');
  });

  it("filtra por rol, excluye lotes pendientes y exporta archivados", async () => {
    const t = await team(); await save(t, expense(t));
    const id = await imported(t, true);
    await env.DB.prepare("UPDATE expense_ledgers SET archived_at = CURRENT_TIMESTAMP WHERE id = ?").bind(t.ledger.id).run();
    const data = await exportLedger(env.DB, as(t, t.member));
    expect(validateExport(contract(), "groupExport", data)).toEqual([]);
    expect(data.invitations).toBeUndefined(); expect(data.auditEvents).toBeUndefined();
    expect(data.group.archivedAt).not.toBeNull();
    expect(data.imports).toEqual([]); expect(data.importSourceRows).toEqual([]); expect(data.comments).toEqual([]);
    expect(JSON.stringify(data)).not.toContain(id);
    await expect(exportLedger(env.DB, as(t, t.outsider))).rejects.toMatchObject({ status: 404 });
  });

  it("lee autorización y contenido en un único batch, sin entregar una membresía revocada durante la resolución", async () => {
    const t = await team(); let batches = 0;
    const db = { prepare: sql => env.DB.prepare(sql), batch: async queries => {
      batches++;
      await env.DB.prepare("DELETE FROM memberships WHERE group_id = ? AND user_id = ?").bind(t.group.id, t.member.id).run();
      return env.DB.batch(queries);
    } };
    await expect(exportLedger(db, as(t, t.member))).rejects.toMatchObject({ status: 404 });
    expect(batches).toBe(1);
  });

  it("una corrección concurrente deja importe, efectos y revisión del mismo snapshot", async () => {
    const t = await team(); const e = await save(t, expense(t));
    const [data] = await Promise.all([exportLedger(env.DB, as(t)), saveEntry(env.DB, { ...as(t), entryId: e.id, expectedRevision: 1,
      idempotencyKey: key(), input: expense(t, { totalMinor: 12000, cashParties: [{ participantId: t.a, direction: "out", amountMinor: 12000 }],
        allocations: [t.a, t.b, t.c].map(participantId => ({ participantId, amountMinor: 4000 })) }) })]);
    const entry = data.entries.find(row => row.id === e.id);
    expect(entry.totalMinor).toBe(entry.revision === 1 ? 10000 : 12000);
    expect(data.ledgerRevision).toBe(data.ledger.revision);
    expect(recalculate(data)).toEqual(sorted(data.balances));
    expect(data.revisions.filter(row => row.entry_id === e.id)).toHaveLength(entry.revision);
  });
});

describe("rutas, permisos y auditoría de exportación", () => {
  it("descarga ambos formatos, audita sin subir revisión y conserva las vistas previas", async () => {
    const t = await team(); await save(t, expense(t)); const cookie = await session(t.member);
    const before = (await readLedger(env.DB, as(t))).ledger.revision;
    const preview = await createImportPreview(env.DB, { ...as(t), fileName: "abierto.csv", csvText: "Fecha,Descripción,Categoría,Coste,Moneda,Ana,Beto\n2026-11-20,Abierto,Comida,10.00,COP,5.00,-5.00\n" });
    for (const format of ["json", "csv"]) {
      const response = await get(`/groups/${t.group.slug}/ledger/export.${format}`, cookie);
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(response.headers.get("content-disposition")).toMatch(new RegExp(`cuentas-claras-${t.group.slug}-\\d{4}-\\d{2}-\\d{2}\\.${format}`, "u"));
      const content = await response.text(); expect(content).not.toContain(t.owner.email);
    }
    expect((await readLedger(env.DB, as(t))).ledger.revision).toBe(before);
    expect(await reviewImportPreview(env.DB, { ...as(t), previewId: preview.previewId, mapping: [t.a, t.b] })).toBeTruthy();
    const events = (await env.DB.prepare("SELECT metadata_json FROM platform_audit_events WHERE group_id = ? AND action = 'ledger_exported'").bind(t.group.id).all()).results;
    expect(events.map(row => JSON.parse(row.metadata_json))).toEqual([{ format: "json", ledgerRevision: before }, { format: "csv", ledgerRevision: before }]);
  });

  it("autoriza antes de limitar, limita por identidad y protege todos los resultados con no-store", async () => {
    const t = await team(); const cookie = await session(t.member); const stranger = await session(t.outsider);
    let called = [];
    const limiter = { limit: async ({ key: identity }) => { called.push(identity); return { success: false }; } };
    const extra = { MUTATION_RATE_LIMITER: limiter };
    const path = `/groups/${t.group.slug}/ledger/export.json`;
    expect((await get(path, stranger, extra)).status).toBe(404); expect(called).toEqual([]);
    const denied = await get(path, cookie, extra); expect(denied.status).toBe(429); expect(denied.headers.get("retry-after")).toBe("60");
    expect(called).toEqual([t.member.id]);
    for (const p of [path, "/perfil/mis-datos.json", "/perfil/exportaciones"]) {
      const response = await get(p); expect(response.status).toBe(303); expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
    for (const status of [429, 503, 500]) {
      const settings = status === 429 ? extra : status === 503 ? { REQUIRE_RATE_LIMITS: "true", MUTATION_RATE_LIMITER: null }
        : { DB: { prepare: sql => env.DB.prepare(sql), batch: async () => { throw new Error("fallo sintético"); } } };
      const response = await get("/perfil/mis-datos.json", cookie, settings);
      expect(response.status).toBe(status); expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
  });

  it("si falla la auditoría no entrega el archivo", async () => {
    const t = await team(); const cookie = await session(t.member);
    const db = { batch: queries => env.DB.batch(queries), prepare: sql => sql.includes("INSERT INTO platform_audit_events")
      ? { bind: () => ({ run: async () => { throw new Error("auditoría no disponible"); } }) } : env.DB.prepare(sql) };
    const response = await get(`/groups/${t.group.slug}/ledger/export.json`, cookie, { DB: db });
    expect(response.status).toBe(500); expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.text()).not.toContain(t.group.name);
  });
});

describe("datos propios de plataforma", () => {
  it("excluye contenido de grupos, identidades ajenas y metadata privada; incluye aceptaciones e invitaciones propias", async () => {
    const t = await team(); await save(t, expense(t));
    await recordAcceptances(env.DB, t.member.id, requiredVersions(), "login");
    await env.DB.prepare(`INSERT INTO platform_audit_events (id, actor_user_id, group_id, action, entity_type, entity_id, metadata_json)
      VALUES (?, ?, ?, 'evento_futuro', 'user', ?, ?)`)
      .bind(key(), t.member.id, t.group.id, t.owner.id, JSON.stringify({ email: t.owner.email, name: "Nombre ajeno" })).run();
    const data = await exportAccount(env.DB, t.member.id);
    expect(validateExport(contract(), "accountExport", data)).toEqual([]);
    expect(data.account.email).toBe(t.member.email); expect(data.memberships[0].role).toBe("member");
    expect(data.invitations[0].email).toBe(t.member.email); expect(data.legalAcceptances).toHaveLength(2);
    const text = JSON.stringify(data); expect(text).not.toContain(t.owner.email); expect(text).not.toContain("Nombre ajeno");
    expect(text).not.toContain(t.owner.id); expect(text).not.toContain("Cena de tres"); expect(text).not.toContain("google_sub");
    expect(text).not.toContain("last_mutation_id"); expect(text).not.toContain("tasking_");
  });

  it("ofrece cuenta y grupos con términos pendientes sin eximir el perfil editable", async () => {
    const t = await team(); const cookie = await session(t.member); const gate = { LEGAL_GATE: "on" };
    expect((await get("/perfil", cookie, gate)).status).toBe(303);
    const accept = await get("/aceptar", cookie, gate); expect(await accept.text()).toContain('href="/perfil/exportaciones"');
    const links = await get("/perfil/exportaciones", cookie, gate); expect(links.status).toBe(200);
    expect(await links.text()).toContain(`/groups/${t.group.slug}/ledger/export`);
    expect((await get(`/groups/${t.group.slug}/ledger/export`, cookie, gate)).status).toBe(200);
    const response = await get("/perfil/mis-datos.json", cookie, gate); expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM platform_audit_events WHERE actor_user_id = ? AND action = 'account_exported'").bind(t.member.id).first()).n).toBe(1);
  });
});
