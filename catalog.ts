import type { ToolSource } from "@tensorpass/aiconnect";

export const plans = [
  { name: "Pine", base: 6, included: 2, extra: 4, gb: 100, history: 7 },
  { name: "Cobalt", base: 16, included: 4, extra: 3, gb: 500, history: 30 },
  { name: "Ember", base: 25, included: 8, extra: 5, gb: 1000, history: 90 },
  { name: "Grove", base: 39, included: 12, extra: 2, gb: 2000, history: 180 },
];

export function compare({
  seats,
  budget,
  minGB = 0,
  minDays = 0,
}: Record<string, unknown>) {
  if (
    typeof seats !== "number" ||
    !Number.isSafeInteger(seats) ||
    seats < 1 ||
    seats > 500 ||
    typeof budget !== "number" ||
    !Number.isFinite(budget) ||
    budget < 0 ||
    typeof minGB !== "number" ||
    !Number.isFinite(minGB) ||
    minGB < 0 ||
    typeof minDays !== "number" ||
    !Number.isSafeInteger(minDays) ||
    minDays < 0
  )
    throw new Error(
      "Use 1–500 whole seats and a nonnegative budget, storage and whole days of history.",
    );
  return plans
    .map((plan) => {
      const over = Math.max(0, seats - plan.included);
      const total = plan.base + over * plan.extra;
      const reasons = [];
      if (total > budget) reasons.push("Over budget");
      if (plan.gb < minGB) reasons.push("Too little storage");
      if (plan.history < minDays) reasons.push("History too short");
      return { ...plan, over, total, reasons };
    })
    .sort(
      (a, b) =>
        Number(!!a.reasons.length) - Number(!!b.reasons.length) ||
        a.total - b.total,
    );
}

export const tools: ToolSource = {
  async listTools() {
    return [
      {
        name: "compare_plans",
        description:
          "Compare all storage plans at monthly team prices in EUR. Empty reasons means a match. Budget is inclusive.",
        annotations: { readOnlyHint: true, openWorldHint: false },
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["seats", "budget"],
          properties: {
            seats: { type: "integer", minimum: 1, maximum: 500 },
            budget: { type: "number", minimum: 0 },
            minGB: { type: "number", minimum: 0 },
            minDays: {
              type: "integer",
              minimum: 0,
              description: "Minimum version history in days",
            },
          },
        },
      },
    ];
  },
  async callTool(name, args) {
    if (name !== "compare_plans") throw new Error("Unknown tool");
    return JSON.stringify(compare(args));
  },
};
