export type RunResult = {
  // finished: ran to the end. error: stopped on an error in the code.
  // checked: compiled, but it needs something the browser cannot provide.
  status: "finished" | "error" | "checked" | "timeout";
  output: string;
  // One line about how the run went, shown beside the output.
  note?: string;
  ms: number;
};

export type RunPhase = (phase: string) => void;
