import { connection } from "next/server";
import { Suspense } from "react";

import { WaveArt } from "@/components/decor/wave-art";
import { CategoryGrid } from "@/components/landing/category-grid";
import { Ecosystem } from "@/components/landing/ecosystem";
import { Faq } from "@/components/landing/faq";
import { Help } from "@/components/landing/help";
import { Hero } from "@/components/landing/hero";
import { NextLevel } from "@/components/landing/next-level";
import { PopularJobs } from "@/components/landing/popular-jobs";
import { Statement } from "@/components/landing/statement";
import { Voices } from "@/components/landing/voices";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { appliedJobIds } from "@/features/applications/applied";
import { getCachedLanding } from "@/features/jobs/cache";

async function Categories() {
  const { counts } = await getCachedLanding();
  return <CategoryGrid counts={counts} />;
}

async function Featured() {
  // The cards show "closes in N days", so this boundary renders per request.
  await connection();
  const { featured, responses } = await getCachedLanding();
  const applied = await appliedJobIds(featured.map((job) => job.id));
  return <PopularJobs jobs={featured} responses={responses} applied={applied} />;
}

function CategoriesFallback() {
  return <CategoryGrid counts={{}} />;
}

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main id="main" className="flex-1">
        <Hero />
        <div className="relative overflow-x-clip">
          <WaveArt
            variant="loop"
            sizes="36rem"
            className="absolute top-[18%] -left-16 hidden w-[36rem] lg:block xl:w-[44rem]"
          />
          <Suspense fallback={<CategoriesFallback />}>
            <Categories />
          </Suspense>
          <Ecosystem />
        </div>
        <Suspense fallback={null}>
          <Featured />
        </Suspense>
        <div className="relative overflow-x-clip">
          <WaveArt
            variant="cee"
            sizes="40rem"
            className="absolute -top-10 -right-12 hidden w-[28rem] md:block lg:w-[34rem] xl:w-[40rem]"
          />
          <Voices />
          <Statement />
        </div>
        <NextLevel />
        <Faq />
        <Help />
      </main>

      <SiteFooter />
    </>
  );
}
