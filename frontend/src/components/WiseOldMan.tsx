import { useState } from "react";

export function WiseOldMan({
  fetchStats,
  defaultUsername = "",
  variant = "card",
}: {
  fetchStats: (username: string) => Promise<void>;
  defaultUsername?: string;
  variant?: "card" | "inline";
}) {
  const [username, setUsername] = useState("");
  const [wasEdited, setWasEdited] = useState(false);
  const [loading, setLoading] = useState(false);

  const effectiveUsername = wasEdited ? username : defaultUsername;

  return (
    <div className={variant === "inline" ? "wom-inline" : "card"}>
      <div className="panel-subtitle">Pull stats from Wise Old Man</div>
      <div className="row">
        <input
          className="input"
          placeholder="Username"
          value={effectiveUsername}
          onChange={(e) => {
            setWasEdited(true);
            setUsername(e.target.value);
          }}
        />
        <button
          className="button ghost"
          onClick={async () => {
            setLoading(true);
            await fetchStats(effectiveUsername);
            setLoading(false);
          }}
          disabled={loading}
        >
          {loading ? "Fetching..." : "Fetch"}
        </button>
        {defaultUsername && (
          <button
            className="button ghost"
            onClick={() => {
              setWasEdited(false);
              setUsername(defaultUsername);
            }}
            disabled={loading}
          >
            Use saved
          </button>
        )}
      </div>
    </div>
  );
}
