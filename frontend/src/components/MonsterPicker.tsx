import type { MonsterSummary } from "../types";

interface MonsterPickerProps {
  monsterQuery: string;
  setMonsterQuery: (v: string) => void;
  monsterOptions: MonsterSummary[];
  selectedMonsterName: string;
  selectedMonsterId: number;
  selectedMonsterStats: MonsterSummary | null;
  monsterError: string | null;
  monsterSearching: boolean;
  onSearch: () => void;
  onSelect: (m: MonsterSummary) => void;
}

export function MonsterPicker({
  monsterQuery,
  setMonsterQuery,
  monsterOptions,
  selectedMonsterName,
  selectedMonsterId,
  selectedMonsterStats,
  monsterError,
  monsterSearching,
  onSearch,
  onSelect,
}: MonsterPickerProps) {
  return (
    <section className="panel stack full">
      <div className="panel-title">Target monster</div>
      <div className="stack">
        <div className="card stack">
          <div className="row">
            <input
              className="input"
              placeholder="Search monster by name"
              value={monsterQuery}
              onChange={(e) => setMonsterQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSearch()}
              style={{ flex: 1 }}
            />
            <button className="button ghost" onClick={onSearch} disabled={monsterSearching}>
              {monsterSearching ? "..." : "Search"}
            </button>
            <button
              className="button ghost"
              onClick={() => setMonsterQuery("")}
              disabled={!monsterQuery}
            >
              Clear
            </button>
          </div>
          {monsterOptions.length > 0 && (
            <div className="dropdown">
              {monsterOptions.map((m) => (
                <div className="dropdown-item" key={m.id} onClick={() => onSelect(m)}>
                  <div className="strong">{m.name}</div>
                  <div className="muted small">#{m.id}</div>
                </div>
              ))}
            </div>
          )}
          {monsterError && <div className="error">{monsterError}</div>}
        </div>

        <div className="card stack">
          <div className="row space">
            <div className="strong">
              {selectedMonsterName ? selectedMonsterName : "No monster selected"}
            </div>
            <div className="pill">#{selectedMonsterId}</div>
          </div>
          {selectedMonsterStats ? (
            <>
              <div className="muted small">
                HP: {selectedMonsterStats.stats?.hitpoints ?? "-"} | Def:{" "}
                {selectedMonsterStats.stats?.defence ?? "-"}
              </div>
              <div className="muted small">
                Magic Def: {selectedMonsterStats.stats?.magic_def ?? "-"} | Ranged Def:{" "}
                {selectedMonsterStats.stats?.ranged_def ?? "-"}
              </div>
              <div className="muted small">
                Melee Def (stab/slash/crush):{" "}
                {[
                  selectedMonsterStats.stats?.stab_def ?? "-",
                  selectedMonsterStats.stats?.slash_def ?? "-",
                  selectedMonsterStats.stats?.crush_def ?? "-",
                ].join(" / ")}
              </div>
            </>
          ) : (
            <div className="muted small">Select a monster to see stats.</div>
          )}
        </div>
      </div>
    </section>
  );
}
