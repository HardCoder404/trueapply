import { connection } from "next/server";
import { Suspense } from "react";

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
        <Suspense fallback={<CategoriesFallback />}>
          <Categories />
        </Suspense>
        <Ecosystem />
        <Suspense fallback={null}>
          <Featured />
        </Suspense>
        <Voices />
        <Statement />
        <NextLevel />
        <Faq />
        <Help />
      </main>

      <SiteFooter />
    </>
  );
}
