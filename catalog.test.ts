import { test } from "node:test";
import assert from "node:assert/strict";
import { compare, tools } from "./catalog.ts";
test("the cheapest eligible plan changes at the extra-seat crossover", () => {
  assert.equal(compare({ seats: 6, budget: 30, minGB: 500 })[0].name, "Cobalt");
  const [best] = compare({ seats: 8, budget: 25, minGB: 500 });
  assert.equal(best.name, "Ember");
  assert.equal(best.total, 25);
  assert.deepEqual(best.reasons, []);
});
test("no plan fits when history and budget conflict", () => {
  assert.ok(
    compare({ seats: 6, budget: 20, minDays: 90 }).every(
      (x) => x.reasons.length,
    ),
  );
});
test("invalid inputs never quote a plan", async () => {
  for (const seats of [0, 1.2, 501, Infinity, "two"])
    assert.throws(() => compare({ seats, budget: 30 }));
  await assert.rejects(tools.callTool("purchase", {}));
  await assert.rejects(
    tools.callTool("compare_plans", { seats: 8, budget: -1 }),
  );
});
