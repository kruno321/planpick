# Planpick

[Try the live demo](https://kruno321.github.io/planpick/) · [AI Connect](https://github.com/tensorpass/aiconnect)

Planpick compares four fictional storage plans. Start with **Six people**, then choose **Grow to eight**. Cobalt costs €22 for six people. At eight seats it costs €28, so Ember at €25 becomes the cheaper option. **Tight budget** illustrates when no plan fits.

![Comparison of four sample plans for six people](overview.png)

## Why a tool handles the prices

The calculator and the AI search call the same TypeScript function. The model translates a question into constraints and explains the tradeoffs. The read-only `compare_plans` tool calculates all four totals, checks capacity and version history, and reports why a plan misses the requirements. The result cards use the catalogue data, independent of the model's prose. Asking about a different team leaves the calculator untouched.

Try asking “Which plan covers eight people and 500 GB for €26 per month?” The calculator works without signing in. The AI search uses TensorPass or a connected provider. Please use sample data only.

<details><summary>Example tool round trip in the browser test</summary>

![SDK rendering a tool response with a simulated model in Playwright](tool-test.png)

The screenshot uses a simulated model gateway. It exercises the real SDK, tool, pricing logic and React cards.
</details>

## Local setup

Use Node.js 26 and npm.

```sh
npm ci --ignore-scripts
npm run dev
```

For your own domain set `VITE_TENSORPASS_SITE_KEY` in `.env.local` and restart Vite. Use only a [public TensorPass site key](https://github.com/tensorpass/aiconnect#the-site-key). Never enter a private model API key. Without a site key the calculator works and the SDK offers account connection.

## Verification

Run `npm test` and `npm run build`. Install Playwright’s browser with `npx playwright install chromium` or set CHROME_CHANNEL=chrome for installed Chrome. Then run `npm run e2e`. The test checks the outgoing tool definition, a model tool call, computed prices in the next request, result cards, scenario isolation and mobile overflow. It does not spend model credits.

Built with OpenAI Codex assistance. The test uses the protocol illustrated by [AI Connect’s demo tests](https://github.com/tensorpass/aiconnect/blob/main/apps/demo/e2e/playedGateway.ts).
