// The editor listens for this and saves what it holds right away.
export const saveEvent = "trueapply:save-attempt";

// Asks the editor to save now and resolves once the save has landed.
export function saveAttempt() {
  const pending: Promise<unknown>[] = [];
  window.dispatchEvent(new CustomEvent(saveEvent, { detail: pending }));
  return Promise.all(pending);
}
