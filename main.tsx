import { createRoot } from "react-dom/client";
import { useState } from "react";
import { AiConnect } from "@tensorpass/aiconnect";
import { AiConnectProvider, AiSearch } from "@tensorpass/aiconnect-react";
import "@tensorpass/aiconnect-react/styles.css";
import { compare, tools } from "./catalog.ts";
import "./style.css";

const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY;
const scenarios = [
  { title: "Six people", seats: 6, budget: 30, minGB: 500, minDays: 30 },
  { title: "Grow to eight", seats: 8, budget: 30, minGB: 500, minDays: 30 },
  { title: "Tight budget", seats: 6, budget: 20, minGB: 500, minDays: 90 },
];
const client = new AiConnect(siteKey ? { siteKey } : {});
const labels = {
  seats: "People",
  budget: "Monthly budget (€)",
  minGB: "Storage (GB)",
  minDays: "File history (days)",
};

function Cards({ rows }: { rows: ReturnType<typeof compare> }) {
  return (
    <section aria-label="Plan comparison">
      {rows.map((p, i) => (
        <article
          key={p.name}
          className={p.reasons.length ? "miss" : i === 0 ? "best" : ""}
        >
          <strong>{p.name}</strong>
          <span>
            {p.reasons.join(" · ") || (i === 0 ? "Best price" : "Fits")}
          </span>
          <h2>
            €{p.total}
            <small> / month</small>
          </h2>
          <div>
            €{p.base} for {p.included} seats + {p.over} × €{p.extra}
          </div>
          <hr />
          {p.gb} GB · {p.history} days of history
        </article>
      ))}
    </section>
  );
}
function App() {
  const [criteria, setCriteria] = useState({
    seats: 6,
    budget: 30,
    minGB: 500,
    minDays: 30,
  });
  let rows;
  try {
    rows = compare(criteria);
  } catch {
    rows = null;
  }
  return (
    <main>
      <header>
        <b>◩ &nbsp;Planpick</b>
        <a href="https://github.com/kruno321/planpick">View source ↗</a>
      </header>
      <h1>Find your team’s storage plan.</h1>
      <p>
        Compare four sample plans in euros. Change the team size to see when
        extra seats make a higher tier cheaper.
      </p>
      <nav aria-label="Example scenarios">
        {scenarios.map(({ title, ...values }) => (
          <button
            key={title}
            aria-pressed={Object.keys(labels).every(
              (k) =>
                criteria[k as keyof typeof labels] ===
                values[k as keyof typeof labels],
            )}
            onClick={() => setCriteria(values)}
          >
            {title}
          </button>
        ))}
      </nav>
      <div className="fields">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              type="number"
              min={k === "seats" ? 1 : 0}
              max={k === "seats" ? 500 : undefined}
              step={k === "budget" ? 0.01 : 1}
              value={Number.isNaN(criteria[k]) ? "" : criteria[k]}
              onChange={(e) =>
                setCriteria({ ...criteria, [k]: e.target.valueAsNumber })
              }
            />
          </label>
        ))}
      </div>
      <p aria-live="polite">
        {!rows
          ? "Enter 1–500 people, a budget, storage and whole days of history."
          : rows[0].reasons.length
            ? "No plan fits. Check the reasons below or adjust your limits."
            : rows[0].name +
              " is the lowest-priced match at €" +
              rows[0].total +
              " per month."}
      </p>
      {rows && <Cards rows={rows} />}
      <aside>
        <h2>Try a different scenario with AI</h2>
        <p>
          Your numbers above stay put. Include the team size and total budget in
          each question.{" "}
          {siteKey
            ? "Questions go to TensorPass or your connected provider."
            : "Connect an AI account to ask. The calculator works without one."}
        </p>
        <AiConnectProvider client={client}>
          <AiSearch
            tools={tools}
            credit
            system="Help choose fictional storage plans. Always use compare_plans for prices and eligibility. Ask for team size and total monthly EUR budget if missing. State the cheapest eligible plan, cost breakdown and tradeoff. Never recommend excluded plans. If no match explain why."
            placeholder="What fits 8 people and 500 GB for €26 a month?"
            suggestions={[
              "Compare 8 seats and 500 GB for €26 a month",
              "Can €20 cover 6 people with 90 days of history?",
            ]}
            toolLabels={{ compare_plans: "Checking plan costs" }}
            renderToolResults={(turn) => {
              const result = turn.tools
                .filter(
                  (t) =>
                    t.visible !== false &&
                    t.call.name === "compare_plans" &&
                    t.result,
                )
                .at(-1);
              if (!result) return null;
              try {
                const rows = compare(result.call.arguments);
                return result.result === JSON.stringify(rows) ? (
                  <Cards rows={rows} />
                ) : null;
              } catch {
                return null;
              }
            }}
          />
        </AiConnectProvider>
      </aside>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
