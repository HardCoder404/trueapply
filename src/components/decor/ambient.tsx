// Soft colour at the edges of the signed-in pages, so a wide screen does not
// end in bare white on either side. Sits behind everything and takes no clicks.
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute top-16 -left-52 size-[36rem] rounded-full bg-[radial-gradient(closest-side,rgb(111_140_255/0.2),transparent)]" />
      <div className="absolute top-[24rem] -right-60 size-[40rem] rounded-full bg-[radial-gradient(closest-side,rgb(255_143_207/0.17),transparent)]" />
      <div className="absolute -bottom-48 left-1/4 size-[32rem] rounded-full bg-[radial-gradient(closest-side,rgb(194_133_255/0.14),transparent)]" />
    </div>
  );
}
