import { getLedgerAccess, exportLedger } from "../ledger.js";
import { exportAccount, exportableGroups } from "../account-export.js";
import { recordExport } from "../ledger-export.js";
import { ledgerCsv } from "../ledger-ui.js";
import { renderGroupExport, renderOwnExports } from "../export-ui.js";
import { page, signedInUser, signInRequired, ledgerFailure } from "../route-kit.js";

export function exportFilename(slug, exportedAt, format) {
  return `cuentas-claras-${slug}-${exportedAt.slice(0, 10)}.${format}`;
}

export function registerExportRoutes(app, { enforceRateLimit }) {
  app.get("/groups/:groupId/ledger/export", async c => {
    const user = await signedInUser(c);
    if (!user) return signInRequired(c);
    try {
      const access = await getLedgerAccess(c.env.DB, c.req.param("groupId"), user.user_id);
      const group = await c.env.DB.prepare("SELECT slug, name FROM groups WHERE id = ?").bind(access.group_id).first();
      return c.html(page("Exportar grupo", renderGroupExport(group)));
    } catch (error) { return ledgerFailure(c, error); }
  });

  for (const format of ["json", "csv"]) app.get(`/groups/:groupId/ledger/export.${format}`, async c => {
    const user = await signedInUser(c);
    if (!user) return signInRequired(c);
    try {
      await getLedgerAccess(c.env.DB, c.req.param("groupId"), user.user_id);
      const limited = await enforceRateLimit(c, c.env?.MUTATION_RATE_LIMITER, user.user_id);
      if (limited) return limited;
      const data = await exportLedger(c.env.DB, { groupId: c.req.param("groupId"), userId: user.user_id });
      const content = format === "json" ? JSON.stringify(data) : ledgerCsv(data);
      await recordExport(c.env.DB, { userId: user.user_id, groupId: data.group.id, format, ledgerRevision: data.ledgerRevision });
      c.header("Content-Disposition", `attachment; filename="${exportFilename(data.group.slug, data.exportedAt, format)}"`);
      return c.body(content, 200, { "Content-Type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8" });
    } catch (error) { return ledgerFailure(c, error); }
  });

  app.get("/perfil/exportaciones", async c => {
    const user = await signedInUser(c);
    if (!user) return signInRequired(c);
    return c.html(page("Mis datos", renderOwnExports(await exportableGroups(c.env.DB, user.user_id))));
  });

  app.get("/perfil/mis-datos.json", async c => {
    const user = await signedInUser(c);
    if (!user) return signInRequired(c);
    const limited = await enforceRateLimit(c, c.env?.MUTATION_RATE_LIMITER, user.user_id);
    if (limited) return limited;
    const data = await exportAccount(c.env.DB, user.user_id);
    const content = JSON.stringify(data);
    await recordExport(c.env.DB, { userId: user.user_id, format: "json" });
    c.header("Content-Disposition", `attachment; filename="homesuite-mis-datos-${data.exportedAt.slice(0, 10)}.json"`);
    return c.body(content, 200, { "Content-Type": "application/json; charset=utf-8" });
  });
}
