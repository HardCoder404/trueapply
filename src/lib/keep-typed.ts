import type { FormEvent } from "react";

// React empties a form's typed fields once its action returns, even when the
// action came back with errors, so one wrong field would wipe everything the
// person wrote. Cancelling that reset keeps it. A form that should start
// fresh after a success passes `clear` as true for that render.
export function keepTyped(clear = false) {
  return (event: FormEvent<HTMLFormElement>) => {
    if (!clear) event.preventDefault();
  };
}
