// Backdrop of the signed-in pages, fixed to the viewport: white on the left
// with a faint pink haze toward the bottom-right corner (`smoke-backdrop` in
// globals.css). Page content sits above it (`relative z-10` on the layout's
// main) and it takes no clicks. Keep it barely visible: stronger washes made
// the whole page look tinted.
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 smoke-backdrop" />
  );
}
