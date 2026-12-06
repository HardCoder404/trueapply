// A short key for a form, made from the values it was filled from. Next keeps
// a page it has shown, fields and all, so a form opened again after a save
// would still hold what it had before. Keyed on its saved values, it starts
// over from them whenever they change.
export function savedKey(...values: unknown[]) {
  let hash = 0;
  for (const char of JSON.stringify(values)) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return hash.toString(36);
}
