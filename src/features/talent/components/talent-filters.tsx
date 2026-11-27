import { Search } from "lucide-react";

import { NumberInput } from "@/components/forms/number-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { experienceLevelLabels, experienceLevels } from "@/lib/constants";

import type { TalentFilters } from "../schemas";

export function TalentFiltersForm({ filters }: { filters: TalentFilters }) {
  return (
    <form
      method="get"
      action="/recruiter/talent"
      className="grid gap-3 rounded-3xl border border-border bg-card p-3 shadow-soft sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_auto_1fr_1fr_auto]"
    >
      <label className="sr-only" htmlFor="q">
        Describe the role
      </label>
      <Input
        id="q"
        name="q"
        placeholder="Describe who you need, e.g. React engineer for fintech"
        defaultValue={filters.q ?? ""}
      />
      <label className="sr-only" htmlFor="skill">
        Skill
      </label>
      <Input
        id="skill"
        name="skill"
        placeholder="Verified skill"
        defaultValue={filters.skill ?? ""}
      />
      <label className="sr-only" htmlFor="min">
        Minimum score
      </label>
      <NumberInput
        id="min"
        name="min"
        max={100}
        maxLength={3}
        placeholder="Min score"
        defaultValue={filters.min ?? ""}
        className="lg:w-32"
      />
      <label className="sr-only" htmlFor="level">
        Experience
      </label>
      <Select id="level" name="level" defaultValue={filters.level ?? ""}>
        <option value="">Any experience</option>
        {experienceLevels.map((level) => (
          <option key={level} value={level}>
            {experienceLevelLabels[level]}
          </option>
        ))}
      </Select>
      <label className="sr-only" htmlFor="location">
        Location
      </label>
      <Input
        id="location"
        name="location"
        placeholder="Location"
        defaultValue={filters.location ?? ""}
      />
      <Button type="submit" variant="outline" className="h-11 px-4">
        <Search data-icon="inline-start" />
        Search
      </Button>
    </form>
  );
}
