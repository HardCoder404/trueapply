// Turns the raw insight numbers into what the insights page shows: how
// ready each verified skill is, where it meets the market, and what to fix
// first. Pure, so it can be tested without a database.

export const bands = [
  { key: "strong", label: "Strong", from: 80 },
  { key: "solid", label: "Solid", from: 60 },
  { key: "developing", label: "Developing", from: 40 },
  { key: "retake", label: "Worth a retake", from: 0 },
] as const;

export type BandKey = (typeof bands)[number]["key"];

// Sixty is where a score starts to count as proven: the line companies'
// "likely to pass" filter also draws.
export const provenFrom = 60;

export function bandOf(score: number): BandKey {
  return bands.find((band) => score >= band.from)!.key;
}

type Input = {
  percentiles: Array<{ skill: string; score: number; topPercent: number; peers: number }>;
  history: Array<{ skill: string; points: Array<{ label: string; value: number }> }>;
  demand: Array<{ skill: string; openings: number; medianLakhs: number }>;
};

export type SkillInsight = {
  skill: string;
  best: number;
  band: BandKey;
  peers: number;
  topPercent: number;
  attempts: Array<{ label: string; value: number }>;
  // Last attempt against the first, when there were at least two.
  change: number | null;
  openings: number;
  medianLakhs: number | null;
};

export type Quadrant = "lead" | "fix" | "strength" | "later";

export function skillInsights({ percentiles, history, demand }: Input) {
  const attemptsOf = new Map(history.map((row) => [row.skill.toLowerCase(), row.points]));
  const demandOf = new Map(demand.map((row) => [row.skill.toLowerCase(), row]));

  const skills: SkillInsight[] = percentiles.map((row) => {
    const key = row.skill.toLowerCase();
    const attempts = attemptsOf.get(key) ?? [];
    const market = demandOf.get(key);
    return {
      skill: row.skill,
      best: row.score,
      band: bandOf(row.score),
      peers: row.peers,
      topPercent: row.topPercent,
      attempts,
      change: attempts.length > 1 ? attempts.at(-1)!.value - attempts[0].value : null,
      openings: market?.openings ?? 0,
      medianLakhs: market ? market.medianLakhs : null,
    };
  });

  // "In demand" is relative to this person's own skills: at least as many
  // open roles as the middle one of them that has any.
  const counts = skills
    .map((skill) => skill.openings)
    .filter(Boolean)
    .sort((a, b) => a - b);
  const busy = counts.length ? counts[Math.floor((counts.length - 1) / 2)] : Infinity;
  const quadrantOf = (skill: SkillInsight): Quadrant => {
    const proven = skill.best >= provenFrom;
    const wanted = skill.openings > 0 && skill.openings >= busy;
    if (proven) return wanted ? "lead" : "strength";
    return wanted ? "fix" : "later";
  };

  const board: Record<Quadrant, SkillInsight[]> = {
    lead: [],
    fix: [],
    strength: [],
    later: [],
  };
  for (const skill of skills) board[quadrantOf(skill)].push(skill);

  // What to work on first: unproven skills that open roles ask for, the
  // most asked-for first, then the better paid.
  const fixFirst = skills
    .filter((skill) => skill.best < provenFrom && skill.openings > 0)
    .sort(
      (a, b) => b.openings - a.openings || (b.medianLakhs ?? 0) - (a.medianLakhs ?? 0),
    )
    .slice(0, 4);

  const bandCounts = Object.fromEntries(
    bands.map((band) => [band.key, skills.filter((s) => s.band === band.key).length]),
  ) as Record<BandKey, number>;

  return {
    skills,
    board,
    fixFirst,
    bandCounts,
    ready: skills.filter((skill) => skill.best >= provenFrom).length,
    attempts: skills.reduce((sum, skill) => sum + skill.attempts.length, 0),
    improved: skills.filter((skill) => (skill.change ?? 0) > 0).length,
  };
}

// Each step of the application funnel with its share of the one before.
export function funnel(applications: {
  total: number;
  responded: number;
  advanced: number;
  offers: number;
}) {
  const steps = [
    { label: "Applied", value: applications.total },
    { label: "Got a reply", value: applications.responded },
    { label: "Shortlisted or later", value: applications.advanced },
    { label: "Offers", value: applications.offers },
  ];
  return steps.map((step, index) => {
    const before = index ? steps[index - 1].value : null;
    return {
      ...step,
      ofPrevious:
        before == null ? null : before ? Math.round((step.value / before) * 100) : null,
    };
  });
}
