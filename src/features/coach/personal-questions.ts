import type { ApplicationStage } from "@/lib/constants";

export type PersonalQuestion = { label: string; question: string };

type Skill = { skill: string; score: number };
type Application = { title: string; company: string; stage: ApplicationStage };

// Questions built from the seeker's own record, so the side panel offers
// things only they would ask: their next interview, their weakest and
// strongest skill, an application that has gone quiet.
export function personalQuestions({
  skills,
  applications,
}: {
  skills: Skill[];
  applications: Application[];
}): PersonalQuestion[] {
  const out: PersonalQuestion[] = [];

  const interview = applications.find(
    (a) => a.stage === "interview" || a.stage === "shortlisted",
  );
  if (interview) {
    out.push({
      label: `Prepare for ${interview.company}`,
      question: `Help me prepare for my ${interview.title} interview at ${interview.company}.`,
    });
  }

  const best = skills[0];
  const weakest = skills.length > 1 ? skills[skills.length - 1] : null;
  if (weakest && weakest.score < 70) {
    out.push({
      label: `Raise ${weakest.skill} from ${weakest.score}`,
      question: `My verified ${weakest.skill} score is ${weakest.score}. How do I raise it?`,
    });
  }
  if (best) {
    out.push({
      label: `Roles for ${best.skill} ${best.score}`,
      question: `Which open roles fit my ${best.skill} score of ${best.score}?`,
    });
  }

  const waiting = applications.find(
    (a) => a.stage === "applied" || a.stage === "reviewed",
  );
  if (waiting) {
    out.push({
      label: `${waiting.company} application`,
      question: `How do my scores compare with what ${waiting.company} wants for ${waiting.title}?`,
    });
  }

  if (!skills.length) {
    out.push({
      label: "Which challenge first",
      question: "I have no verified skills yet. Which challenge should I take first?",
    });
  }
  if (!applications.length) {
    out.push({
      label: "Where to apply first",
      question: "I have not applied anywhere yet. Which role should I go for first?",
    });
  }

  return out.slice(0, 4);
}
