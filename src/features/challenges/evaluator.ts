import type { EvaluationBreakdown } from "@/db/schema";
import { completeJson } from "@/lib/ai/groq";
import type { ChallengeMode } from "@/lib/constants";
import type { ChallengeBrief } from "@/db/schema";
import { briefText } from "./brief";

import { evaluation } from "./schemas";
import { candidateText, candidateTextRule } from "@/lib/ai/candidate-text";

const evaluatorPrompt = `You grade work samples for a hiring platform. Be strict, specific and fair. The candidate reads your feedback.

Score four dimensions as integers:
- correctness (0-40): does it do what the brief asked? 0 if it does not attempt the task, is a placeholder, or only restates the brief.
- quality (0-25): structure, naming, sensible decisions for the context.
- edge_cases (0-20): handles empty input, errors, boundaries that matter for this task.
- readability (0-15): could a teammate maintain it?

Run output, when present, is reported by the candidate's browser and cannot be checked, so treat it as a hint and judge the code itself. Grade against the rubric. Do not reward length.
If starter code was given, grade how the candidate worked within it: the brief asked for a fix or an extension, so a wholesale rewrite that discards the given structure loses quality and readability points even when it runs.
If the task is on the AI-allowed track, the starter code is an AI-written draft with planted defects and the candidate was free to use AI tools; do not penalise that. Score correctness per planted defect (listed for you, hidden from the candidate): about half its share for identifying it with the right impact, the other half when the fix is correct. Take quality points off for harmless things reported as defects, and judge how clearly the impact of each defect is explained under readability.

${candidateTextRule}

Respond with JSON only:
{"correctness":0,"quality":0,"edge_cases":0,"readability":0,"feedback":"2-4 sentences addressed to the candidate","strengths":["..."],"gaps":["..."]}`;

type SubmissionToGrade = {
  challenge: {
    title: string;
    description: string;
    brief?: ChallengeBrief | null;
    skill: string;
    rubric: string[];
    language: string | null;
    starterCode: string | null;
    mode: ChallengeMode;
    answerKey: string | null;
  };
  answer: string;
  runOutput?: string | null;
};

export type Evaluation = {
  score: number;
  feedback: string;
  breakdown: EvaluationBreakdown;
  // Nothing of the candidate's to grade: an empty answer or the starter code
  // handed back as it was.
  untouched?: boolean;
};

const squash = (code: string) => code.replace(/\s+/g, "");

export function untouched(answer: string, starterCode: string | null) {
  const mine = squash(answer);
  return mine === "" || (starterCode != null && mine === squash(starterCode));
}

type Rubric = {
  correctness: number;
  quality: number;
  edge_cases: number;
  readability: number;
  strengths: string[];
};

// Quality, edge cases and readability describe how a solution is built. With
// no part of the task done there is no solution, only the starter code or a
// stub, and its tidiness is not the candidate's work, nor a strength of it.
export function applyRubricRules<T extends Rubric>(result: T): T {
  if (result.correctness > 0) return result;
  return { ...result, quality: 0, edge_cases: 0, readability: 0, strengths: [] };
}

function nothingToGrade(): Evaluation {
  return {
    score: 0,
    feedback:
      "The submission is the starter code as it was given, so there is no work of yours to grade. Every part of the rubric scores zero.",
    breakdown: {
      correctness: 0,
      quality: 0,
      edgeCases: 0,
      readability: 0,
      strengths: [],
      gaps: ["No change was made to the starter code"],
    },
    untouched: true,
  };
}

export async function evaluateSubmission({
  challenge,
  answer,
  runOutput,
}: SubmissionToGrade): Promise<Evaluation> {
  if (untouched(answer, challenge.starterCode)) return nothingToGrade();

  const raw = await completeJson({
    system: evaluatorPrompt,
    user: [
      `Challenge: ${challenge.title} (skill: ${challenge.skill}${challenge.language ? `, language: ${challenge.language}` : ""})`,
      `Brief:\n${briefText(challenge)}`,
      `Rubric:\n${challenge.rubric.map((item) => `- ${item}`).join("\n")}`,
      challenge.starterCode
        ? `Starter code the candidate was given:\n${challenge.starterCode}`
        : "Starter code: none",
      ...(challenge.mode === "ai_allowed"
        ? [
            `Track: AI allowed. Planted defects (grader only):\n${challenge.answerKey ?? "not recorded; judge the review on its merits"}`,
          ]
        : []),
      candidateText("Candidate submission", answer),
      runOutput
        ? candidateText("Run output reported by the candidate's browser", runOutput)
        : "Run output: not provided",
    ].join("\n\n"),
    schema: evaluation,
    maxTokens: 1200,
  });
  const result = applyRubricRules(raw);

  return {
    score: result.correctness + result.quality + result.edge_cases + result.readability,
    feedback: result.feedback,
    breakdown: {
      correctness: result.correctness,
      quality: result.quality,
      edgeCases: result.edge_cases,
      readability: result.readability,
      strengths: result.strengths,
      gaps: result.gaps,
    },
  };
}
