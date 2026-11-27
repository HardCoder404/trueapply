import { WaveArt } from "./wave-art";

// The backdrop of the signed-in pages: colour washes at the edges and, once the
// screen is wide enough to leave a margin beside the content, the landing
// page's wave artwork running through that margin, faded out before it reaches
// the content. Sits behind everything and takes no clicks.
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(246_244_255)_0%,rgb(255_255_255)_38%,rgb(255_248_252)_100%)]" />
      <div className="absolute -top-24 -left-64 size-[46rem] rounded-full bg-[radial-gradient(closest-side,rgb(111_140_255/0.34),transparent)]" />
      <div className="absolute top-[18rem] -right-72 size-[50rem] rounded-full bg-[radial-gradient(closest-side,rgb(255_143_207/0.3),transparent)]" />
      <div className="absolute -bottom-64 left-[18%] size-[42rem] rounded-full bg-[radial-gradient(closest-side,rgb(194_133_255/0.24),transparent)]" />
      <WaveArt
        variant="cee"
        sizes="30rem"
        className="absolute top-20 -left-[15rem] hidden w-[30rem] [mask-image:linear-gradient(to_right,black_45%,transparent)] opacity-60 mix-blend-multiply min-[1600px]:block"
      />
      <WaveArt
        variant="loop"
        sizes="30rem"
        className="absolute -right-[15rem] -bottom-40 hidden w-[30rem] [mask-image:linear-gradient(to_left,black_45%,transparent)] opacity-60 mix-blend-multiply min-[1600px]:block"
      />
    </div>
  );
}
