import { test, expect } from "@playwright/test";
import { createServer } from "vite";
import type { ViteDevServer } from "vite";

let server: ViteDevServer;
test.use({ channel: process.env.CHROME_CHANNEL || undefined });
test.beforeAll(async () => {
  server = await createServer({
    server: { host: "127.0.0.1", port: 4789, strictPort: true },
    define: {
      "import.meta.env.VITE_TENSORPASS_SITE_KEY": JSON.stringify(
        "tpk_e2eSiteKeyOfTheDemo0000",
      ),
    },
  });
  await server.listen();
});
test.afterAll(async () => {
  await server?.close();
});
test("the SDK requests live catalogue data and displays the computed result", async ({
  page,
}) => {
  const origin = "http://127.0.0.1:4789";
  let output: any;
  await page.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === origin) return route.continue();
    if (url.origin !== "https://plan.tensorpass.app") return route.abort();
    const headers = {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET,POST",
      "access-control-allow-headers":
        req.headers()["access-control-request-headers"] || "*",
    };
    if (req.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    if (url.pathname !== "/v1/chat/completions")
      return route.fulfill({ headers, json: { status: "active", plans: [] } });
    const body = req.postDataJSON();
    const tool = body.messages.find((m: any) => m.role === "tool");
    const event = (delta: unknown, finish_reason: string | null) =>
      "data: " +
      JSON.stringify({ choices: [{ delta, finish_reason }] }) +
      "\n\n";
    let stream;
    if (tool) {
      output = JSON.parse(
        tool.content.slice(
          tool.content.indexOf("["),
          tool.content.lastIndexOf("]") + 1,
        ),
      );
      stream = event(
        {
          content:
            "Lowest eligible price: €" +
            output[0].total +
            " for " +
            output[0].name +
            ".",
        },
        "stop",
      );
    } else {
      expect(body.tools.map((t: any) => t.function.name)).toContain(
        "compare_plans",
      );
      stream =
        event(
          {
            tool_calls: [
              {
                index: 0,
                id: "case1",
                type: "function",
                function: {
                  name: "compare_plans",
                  arguments: JSON.stringify({
                    seats: 8,
                    minGB: 500,
                    budget: 26,
                  }),
                },
              },
            ],
          },
          null,
        ) + event({}, "tool_calls");
    }
    await route.fulfill({
      headers,
      contentType: "text/event-stream",
      body: stream + "data: [DONE]\n\n",
    });
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      "aiconnect:web-account",
      JSON.stringify({
        account: "tensorpass",
        accessToken: "fixture",
        refreshToken: "fixture",
        expiresAt: Date.now() + 600000,
      }),
    ),
  );
  await page.goto(origin);
  await expect(page.locator("main > section article").first()).toContainText(
    "Cobalt",
  );
  await page.screenshot({ path: "test-results/overview.png", fullPage: true });
  await page.getByRole("button", { name: "Tight budget" }).click();
  await expect(page.getByText("No plan fits.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Grow to eight" }).click();
  await expect(page.locator("main > section article").first()).toContainText(
    "Ember",
  );
  await page.getByLabel("People").fill("6");
  await page
    .locator(".aic-search-input")
    .fill("Compare 8 seats and 500 GB for €26 a month");
  await page.locator(".aic-search-input").press("Enter");
  await expect(page.locator(".aic-answer")).toContainText("€25 for Ember");
  expect(output[0].reasons).toEqual([]);
  expect(output.find((p: any) => p.name === "Cobalt").total).toBe(28);
  await expect(page.locator("aside article").first()).toContainText("Ember");
  await expect(page.locator("main > section article").first()).toContainText(
    "Cobalt",
  );
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
