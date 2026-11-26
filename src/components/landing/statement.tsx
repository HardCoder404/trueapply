export function Statement() {
  return (
    <section className="relative mx-auto w-full max-w-[100rem] px-5 py-6 sm:px-8 sm:py-10">
      <div className="rounded-[2.5rem] bg-accent px-6 py-16 text-center sm:px-12 sm:py-24">
        <p className="text-sm font-semibold tracking-[0.2em] text-accent-foreground uppercase">
          Why TrueApply
        </p>
        <p className="mx-auto mt-6 max-w-4xl text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl lg:text-[2.5rem] lg:leading-[1.2]">
          We believe{" "}
          <span className="text-gradient">creating a clearer path for job seekers</span>{" "}
          and connecting employers with the right talent is essential for building a more
          intelligent workforce in the future.
        </p>
      </div>
    </section>
  );
}
