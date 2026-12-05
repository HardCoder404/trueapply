import { completeJson } from "@/lib/ai/groq";
import type { ChallengeMode } from "@/lib/constants";
import type { ChallengeBrief } from "@/db/schema";
import { briefText } from "./brief";

import { defenseQuestionCount } from "./authorship";
import { defenseGrading, defenseQuestions } from "./schemas";

const questionPrompt = `You interview a candidate about code they submitted a minute ago. Write exactly ${defenseQuestionCount} short questions that only someone who wrote and understood THIS submission can answer well.

Rules:
- Each question names something concrete in the submission: a function, a variable, a condition, a data structure, an ordering, a decision. Quote the identifier.
- Ask why it is there, what would break without it, or what happens on a specific input. Never ask generic questions ("what does your code do", "how would you test it").
- One sentence each, under 200 characters, answerable in two minutes of typing by the author.
- If the submission is prose rather than code, ask about its specific claims and choices the same way.

Respond with JSON only:
{"questions":["...","...","..."]}`;

const gradingPrompt = `You check whether a candidate can explain the code they submitted. You have the task, the submission, the questions and their timed answers.

Score each answer 0-100 for how accurately and specifically it explains THIS code:
- 85-100: correct, specific to the code, shows the reasoning behind it.
- 50-84: mostly right but vague, or partly mistaken about their own code.
- 1-49: generic, could have been written without reading the code, or contradicts it.
- 0: blank, off-topic, or a refusal.
Do not reward length or polish. A short precise answer beats a long generic one.

Then give "overall" (0-100): how convinced you are that the candidate wrote and understands the submission. "summary" is one sentence for the recruiter.

Respond with JSON only:
{"answers":[{"score":0,"note":"one short sentence"}],"overall":0,"summary":"..."}`;

type ChallengeContext = {
  title: string;
  description: string;
  brief?: ChallengeBrief | null;
  skill: string;
  language: string | null;
  mode?: ChallengeMode;
};

export async function generateDefenseQuestions({
  challenge,
  code,
}: {
  challenge: ChallengeContext;
  code: string;
}) {
  const result = await completeJson({
    system: questionPrompt,
    user: [
      `Task: ${challenge.title} (skill: ${challenge.skill}${challenge.language ? `, language: ${challenge.language}` : ""})`,
      `Brief:\n${briefText(challenge).slice(0, 4000)}`,
      `Submission:\n${code.slice(0, 12000)}`,
      ...(challenge.mode === "ai_allowed"
        ? [
            "The candidate was allowed to use AI tools on this task, so do not ask how they wrote it. Ask why a change they made was needed, and what the original draft did wrong on a concrete input.",
          ]
        : []),
    ].join("\n\n"),
    schema: defenseQuestions,
    maxTokens: 600,
  });
  return result.questions;
}

export async function gradeDefense({
  challenge,
  code,
  questions,
  answers,
}: {
  challenge: ChallengeContext;
  code: string;
  questions: string[];
  answers: Array<string | null>;
}) {
  const result = await completeJson({
    system: gradingPrompt,
    user: [
      `Task: ${challenge.title} (skill: ${challenge.skill})`,
      `Brief:\n${briefText(challenge).slice(0, 4000)}`,
      `Submission:\n${code.slice(0, 12000)}`,
      ...questions.map(
        (question, index) =>
          `Question ${index + 1}: ${question}\nAnswer ${index + 1}: ${answers[index]?.trim() || "(no answer)"}`,
      ),
    ].join("\n\n"),
    schema: defenseGrading,
    maxTokens: 700,
  });
  return {
    answers: questions.map((_, index) => ({
      score: answers[index]?.trim() ? (result.answers[index]?.score ?? 0) : 0,
      note: answers[index]?.trim() ? (result.answers[index]?.note ?? "") : "No answer.",
    })),
    overall: result.overall,
    summary: result.summary,
  };
}
