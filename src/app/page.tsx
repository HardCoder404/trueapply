import { connection } from "next/server";
import { Suspense } from "react";

import { WaveLines } from "@/components/decor/wave-lines";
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
import { getCachedLanding } from "@/features/jobs/cache";

async function Categories() {
  const { counts } = await getCachedLanding();
  return <CategoryGrid counts={counts} />;
}

async function Featured() {
  // The cards show "closes in N days", so this boundary renders per request.
  await connection();
  const { featured, responses } = await getCachedLanding();
  return <PopularJobs jobs={featured} responses={responses} />;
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
          <WaveLines
            variant="loop"
            flip="x"
            className="absolute top-[16%] -left-6 hidden h-[68rem] w-[34rem] lg:block xl:w-[42rem]"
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
          <WaveLines
            variant="loop"
            className="absolute inset-y-0 -right-6 hidden w-[26rem] md:block lg:w-[40rem] xl:w-[48rem] 2xl:w-[58rem]"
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
