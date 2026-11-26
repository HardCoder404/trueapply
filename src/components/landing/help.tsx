import { Button } from "@/components/ui/button";

export function Help() {
  return (
    <section className="mx-auto w-full max-w-[100rem] px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="ink-panel rounded-[2.5rem] px-6 py-16 text-center sm:px-12 sm:py-20">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          We&apos;re Here To Help
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-white/75">
          Have questions, feedback, or just want to say hi? The team is ready to support
          you — whether you&apos;re a job seeker, a recruiter, or just curious about how
          the Reality Score works.
        </p>
        <Button asChild size="lg" className="mt-9 h-12 px-9 text-[15px]">
          <a
            href="https://github.com/HardCoder404/trueapply/issues"
            target="_blank"
            rel="noreferrer"
          >
            Contact Us
          </a>
        </Button>
      </div>
    </section>
  );
}
