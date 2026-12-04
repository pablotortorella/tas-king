import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { emulateScheme, openBook, seedEntriesViaForm } from "./helpers.js";

for (const width of [390, 1280]) for (const scheme of ["light", "dark"]) {
  test(`exportar grupo y cuenta: ${width}px, ${scheme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await emulateScheme(page, scheme);
    const { book } = await openBook(page, `export-${width}-${scheme}`);
    await seedEntriesViaForm(page, book, [{ description: "Cena para exportar", amount: "100,00" }]);
    await page.goto(book);
    await page.getByRole("link", { name: "Exportar", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${book}/ledger/export$`, "u"));
    const buttons = ["Descargar todo (JSON)", "Descargar movimientos (CSV)"];
    for (const name of buttons) {
      const link = page.getByRole("link", { name, exact: true });
      const box = await link.boundingBox(); expect(box.height).toBeGreaterThanOrEqual(44);
      await link.focus(); await expect(link).toBeFocused();
      const pending = page.waitForEvent("download"); await link.click(); const download = await pending;
      expect(download.suggestedFilename()).toMatch(/^cuentas-claras-.+-\d{4}-\d{2}-\d{2}\.(json|csv)$/u);
      expect(await download.failure()).toBeNull();
      const content = await readFile(await download.path(), "utf8");
      if (name.endsWith("(JSON)")) {
        const data = JSON.parse(content); expect(data.schemaVersion).toBe(4);
        expect(data.entries[0].description).toBe("Cena para exportar"); expect(data.comments).toEqual([]);
      } else { expect(content).toContain('"participante","cargado_por"'); expect(content).toContain("Cena para exportar"); }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto(`${book}/settings`); await page.getByRole("link", { name: "Exportar grupo", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${book}/ledger/export$`, "u"));
    await page.goto("/perfil");
    const own = page.getByRole("link", { name: "Descargar mis datos (JSON)", exact: true });
    await expect(own).toBeVisible(); expect((await own.boundingBox()).height).toBeGreaterThanOrEqual(44);
    const pending = page.waitForEvent("download"); await own.click(); const download = await pending;
    const data = JSON.parse(await readFile(await download.path(), "utf8"));
    expect(data.schemaVersion).toBe(1); expect(data.memberships.some(group => book.endsWith(group.slug))).toBe(true);
    expect(data.entries).toBeUndefined(); expect(download.suggestedFilename()).toMatch(/^homesuite-mis-datos-\d{4}-\d{2}-\d{2}\.json$/u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
