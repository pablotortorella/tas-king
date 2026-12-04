// Validador del subconjunto de JSON Schema usado por el documento; sin dependencias de runtime.
// Las definiciones, campos y tipos viven en el contrato Markdown, nunca se derivan del exportador.
export function validateExport(schema, definition, value) {
  const errors = [];
  function check(rule, item, path) {
    if (rule.$ref) return check(schema.$defs[rule.$ref.split("/").at(-1)], item, path);
    if (rule.anyOf) {
      const start = errors.length;
      for (const candidate of rule.anyOf) {
        errors.length = start;
        check(candidate, item, path);
        if (errors.length === start) return;
      }
      errors.length = start;
      errors.push(`${path}: no coincide con anyOf`);
      return;
    }
    if (Object.hasOwn(rule, "const") && item !== rule.const) errors.push(`${path}: const`);
    if (rule.enum && !rule.enum.includes(item)) errors.push(`${path}: enum`);
    if (rule.type) {
      const types = Array.isArray(rule.type) ? rule.type : [rule.type];
      const matches = types.some(type => type === "null" ? item === null
        : type === "array" ? Array.isArray(item)
          : type === "object" ? item !== null && typeof item === "object" && !Array.isArray(item)
            : type === "integer" ? Number.isSafeInteger(item) : typeof item === type);
      if (!matches) { errors.push(`${path}: tipo ${types.join("|")}`); return; }
    }
    if (rule.properties) {
      for (const key of rule.required ?? []) if (!Object.hasOwn(item, key)) errors.push(`${path}.${key}: requerido`);
      for (const [key, child] of Object.entries(item)) {
        if (rule.properties[key]) check(rule.properties[key], child, `${path}.${key}`);
        else if (rule.additionalProperties === false) errors.push(`${path}.${key}: no documentado`);
      }
    }
    if (rule.items) item.forEach((child, i) => check(rule.items, child, `${path}[${i}]`));
  }
  check(schema.$defs[definition], value, definition);
  return errors;
}
