import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ledgerCsv } from "../src/ledger-ui.js";
import { validateExport } from "./helpers/export-contract.js";

const document = readFileSync(new URL("../../../docs/HOMESUITE_CUENTAS_CLARAS_EXPORTACION.md", import.meta.url), "utf8");
const schema = JSON.parse(document.match(/```json\n([\s\S]+?)\n```/u)[1]);

describe("contrato de exportación documentado", () => {
  it("valida campos anidados, tipos, ausencias y campos nuevos", () => {
    const comment = { id: "c", entryId: "e", authorUserId: "u", authorName: "Ana", body: "Listo", createdAt: "2026-11-22 00:00:00" };
    expect(validateExport(schema, "comment", comment)).toEqual([]);
    expect(validateExport(schema, "comment", { ...comment, body: 4 })).not.toEqual([]);
    const { authorUserId, ...withoutAuthor } = comment;
    expect(validateExport(schema, "comment", withoutAuthor)).not.toEqual([]);
    expect(validateExport(schema, "comment", { ...comment, token: "interno" })).not.toEqual([]);
    const merge = { id: "m", actorUserId: "u", sourceId: "p1", targetId: "p2", planned: 1, changed: 1, voided: 0, createdAt: "2026-11-22 00:00:00", items: [] };
    expect(validateExport(schema, "merge", merge)).toEqual([]);
    expect(validateExport(schema, "merge", { ...merge, token: "secreto" })).not.toEqual([]);
  });
});

describe("CSV legible y seguro", () => {
  it("añade nombres, conserva columnas y escapa fórmulas/comillas/saltos", () => {
    const csv = ledgerCsv({ participants: [{ id: "p", displayName: ' =SUM(1,2) "A"' }], entries: [{
      id: "e", occurredAt: "2026-11-22", type: "expense", description: "+fórmula", note: "@nota\nsegunda línea",
      currency: "USD", totalMinor: 100, status: "active", revision: 1, creatorName: "-Autor",
      effects: [{ participantId: "p", amountMinor: -50 }],
    }] });
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv.split("\r\n")[0].endsWith('"participante","cargado_por"')).toBe(true);
    expect(csv).toContain('"\' =SUM(1,2) ""A"""');
    expect(csv).toContain('"\'+fórmula"');
    expect(csv).toContain('"\'@nota\nsegunda línea"');
    expect(csv).toContain('"\'-Autor"');
    expect(csv).toContain('"-50"');
  });
});
