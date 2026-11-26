import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

import { SearchFields } from "./search-fields";

import type { JobFilters } from "../schemas";

const salaryFloors = [5, 10, 20, 30, 50];

export function JobFiltersForm({ filters }: { filters: JobFilters }) {
  return (
    <form method="get" action="/jobs" role="search" className="mx-auto w-full max-w-4xl">
      <div className="flex flex-col gap-2 rounded-[2rem] border border-border bg-card p-2 shadow-lift sm:flex-row sm:items-center sm:rounded-full sm:pl-5">
        <SearchFields q={filters.q} location={filters.location} />
        <Button type="submit" size="lg" className="h-12 px-8 text-base sm:h-14 sm:px-10">
          Search
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <label className="sr-only" htmlFor="min">
          Minimum salary
        </label>
        <Select
          id="min"
          name="min"
          defaultValue={filters.min ?? ""}
          className="font-medium"
        >
          <option value="">Any salary</option>
          {salaryFloors.map((floor) => (
            <option key={floor} value={floor}>
              ₹{floor}L and up
            </option>
          ))}
        </Select>

        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-4 text-sm font-medium has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground">
          <input
            type="checkbox"
            name="remote"
            value="1"
            defaultChecked={Boolean(filters.remote)}
            className="size-4 accent-primary"
          />
          Remote only
        </label>

        {filters.skill && (
          <>
            <input type="hidden" name="skill" value={filters.skill} />
            <span className="inline-flex h-11 items-center rounded-full bg-accent px-4 text-sm font-medium text-accent-foreground">
              Skill: {filters.skill}
            </span>
          </>
        )}

        <Button type="submit" variant="secondary" className="h-11 px-5">
          Apply filters
        </Button>
      </div>
    </form>
  );
}
