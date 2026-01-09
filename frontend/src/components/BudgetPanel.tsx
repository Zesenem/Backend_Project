import { useState } from "react";
import { parseBudgetInput } from "../utils";

interface BudgetPanelProps {
  budget: number | "";
  setBudget: (v: number | "") => void;
}

export function BudgetPanel({ budget, setBudget }: BudgetPanelProps) {
  const [budgetInput, setBudgetInput] = useState(budget === "" ? "" : String(budget));

  const quickBudgets = [
    { label: "500k", amount: 500_000 },
    { label: "5M", amount: 5_000_000 },
    { label: "50M", amount: 50_000_000 },
    { label: "100M", amount: 100_000_000 },
  ];

  return (
    <section className="panel stack">
      <div className="panel-title">Upgrade Budget</div>
      <label className="field">
        <span>Budget (gp)</span>
        <input
          className="input"
          type="text"
          value={budgetInput}
          placeholder="No budget limit (e.g. 5m, 5000000)"
          onChange={(e) => {
            const v = e.target.value;
            setBudgetInput(v);
            const parsed = parseBudgetInput(v);
            if (parsed === "") {
              setBudget("");
            } else if (parsed != null) {
              setBudget(parsed);
            }
          }}
        />
      </label>
      <div className="budget-quick">
        {quickBudgets.map((b) => (
          <button
            type="button"
            key={b.label}
            className="button ghost tiny"
            onClick={() => {
              const current = budget === "" ? 0 : budget;
              const next = current + b.amount;
              setBudget(next);
              setBudgetInput(String(next));
            }}
          >
            +{b.label}
          </button>
        ))}
        <button
          type="button"
          className="button ghost tiny"
          onClick={() => {
            setBudget("");
            setBudgetInput("");
          }}
        >
          Clear
        </button>
      </div>
    </section>
  );
}
