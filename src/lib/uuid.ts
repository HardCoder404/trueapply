const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Ids from addresses and forms are checked before they reach a uuid column,
// so a mangled link is "not found" rather than a database error.
export function isUuid(value: string) {
  return uuidPattern.test(value);
}
