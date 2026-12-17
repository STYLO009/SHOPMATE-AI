/**
 * Canonical agent pipeline shared by the chat page and the floating dock.
 *
 * Keys mirror `STAGE_LABELS` in backend/app/graph/shopping_graph.py — the
 * SSE stream emits exactly these node names as each agent finishes, so the
 * progress rail below shows *real* execution state, never a scripted fake.
 */

export interface AgentStage {
  key: string;
  label: string;
  /** Short label for narrow layouts. */
  short: string;
}

export const AGENT_STAGES: AgentStage[] = [
  { key: "understand_node", label: "Understanding your request", short: "Understand" },
  { key: "search_node", label: "Searching product providers", short: "Search" },
  { key: "compare_node", label: "Comparing listed products", short: "Compare" },
  { key: "review_node", label: "Analysing customer reviews", short: "Reviews" },
  { key: "spec_node", label: "Extracting specifications", short: "Specs" },
  { key: "recommend_node", label: "Ranking recommendations", short: "Rank" },
  { key: "advise_node", label: "Writing shopping advice", short: "Advise" },
];

export const STAGE_INDEX: Record<string, number> = Object.fromEntries(
  AGENT_STAGES.map((s, i) => [s.key, i]),
);
