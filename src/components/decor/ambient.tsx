// Pinkish gradient smoke behind the signed-in pages: a few blurred pools of
// the brand's pink, lilac and violet, fixed to the viewport. Page content sits
// above it (`relative z-10` on the layout's main) and it takes no clicks.
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute -top-28 -left-44 size-[38rem] rounded-full bg-[#ff9ad5]/30 blur-[110px]" />
      <div className="absolute top-1/3 -right-52 size-[42rem] rounded-full bg-[#c77dff]/25 blur-[120px]" />
      <div className="absolute top-1/2 -left-60 size-[30rem] rounded-full bg-[#ffb36b]/15 blur-[110px]" />
      <div className="absolute -bottom-44 left-1/3 size-[36rem] rounded-full bg-[#8f85ff]/20 blur-[120px]" />
    </div>
  );
}
