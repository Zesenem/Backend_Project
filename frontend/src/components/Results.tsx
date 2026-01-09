import { useMemo, useState } from "react";
import type { LoadoutEntry, Metrics, Upgrade } from "../types";
import { getTopUpgrades, getUpgradesBySlot } from "../utils";

interface ResultsProps {
  selectedMonsterName: string;
  monsterId: number;
  metaStyle: string;
  attackStyle: string;
  bankCount: number;
  loadoutCount: number;
  upgradeCount: number;
  metrics: Metrics | null;
  loadout: LoadoutEntry[];
  upgrades: Upgrade[];
  budget: number | "";
}

const EQUIP_AREAS = [
  { slot: "head", area: "head" },
  { slot: "cape", area: "cape" },
  { slot: "neck", area: "neck" },
  { slot: "ammo", area: "ammo" },
  { slot: "weapon", area: "weapon" },
  { slot: "body", area: "body" },
  { slot: "shield", area: "shield" },
  { slot: "legs", area: "legs" },
  { slot: "hands", area: "hands" },
  { slot: "feet", area: "feet" },
  { slot: "ring", area: "ring" },
];
const SLOT_ICONS: Record<string, string> = {
  head: "https://oldschool.runescape.wiki/w/Special:FilePath/Head_slot.png",
  cape: "https://oldschool.runescape.wiki/w/Special:FilePath/Cape_slot.png",
  neck: "https://oldschool.runescape.wiki/w/Special:FilePath/Neck_slot.png",
  ammo: "https://oldschool.runescape.wiki/w/Special:FilePath/Ammo_slot.png",
  weapon: "https://oldschool.runescape.wiki/w/Special:FilePath/Weapon_slot.png",
  shield: "https://oldschool.runescape.wiki/w/Special:FilePath/Shield_slot.png",
  body: "https://oldschool.runescape.wiki/w/Special:FilePath/Body_slot.png",
  legs: "https://oldschool.runescape.wiki/w/Special:FilePath/Legs_slot.png",
  hands: "https://oldschool.runescape.wiki/w/Special:FilePath/Hands_slot.png",
  feet: "https://oldschool.runescape.wiki/w/Special:FilePath/Feet_slot.png",
  ring: "https://oldschool.runescape.wiki/w/Special:FilePath/Ring_slot.png",
};

export function Results({
  selectedMonsterName,
  monsterId,
  metaStyle,
  attackStyle,
  bankCount,
  loadoutCount,
  upgradeCount,
  metrics,
  loadout,
  upgrades,
  budget,
}: ResultsProps) {
  const [upgradeView, setUpgradeView] = useState<"slot" | "overall">("slot");
  const upgradesBySlot = getUpgradesBySlot(upgrades, budget, 3);
  const slotOrder = EQUIP_AREAS.map((area) => area.slot);
  const hasUpgrades = slotOrder.some((slot) => upgradesBySlot[slot]?.length);
  const topOverall = useMemo(() => getTopUpgrades(upgrades, budget), [upgrades, budget]);

  function formatHitChance(delta: number | null | undefined) {
    if (delta == null) return null;
    const value = delta * 100;
    const sign = value >= 0 ? "+" : "";
    return `${sign}${value.toFixed(1)}% hit`;
  }

  function statSummary(item: Upgrade["upgradeItem"] | null | undefined) {
    const stats = item?.stats ?? {};
    const attack =
      metaStyle === "stab"
        ? stats.attack_stab ?? 0
        : metaStyle === "slash"
        ? stats.attack_slash ?? 0
        : metaStyle === "crush"
        ? stats.attack_crush ?? 0
        : metaStyle === "ranged"
        ? stats.attack_ranged ?? 0
        : stats.attack_magic ?? 0;
    const strength =
      metaStyle === "ranged"
        ? stats.ranged_strength ?? 0
        : metaStyle === "magic"
        ? stats.magic_damage ?? 0
        : stats.melee_strength ?? 0;
    const label = metaStyle === "magic" ? "Magic dmg" : "Str";
    const speed = item?.slot === "weapon" ? stats.attack_speed : undefined;
    return {
      attack,
      strength,
      label,
      speed,
    };
  }

  function tooltipStats(item: LoadoutEntry["item"]) {
    const stats = item.stats ?? {};
    const attackLine = `Atk ${stats.attack_stab ?? 0}/${stats.attack_slash ?? 0}/${
      stats.attack_crush ?? 0
    }/${stats.attack_ranged ?? 0}/${stats.attack_magic ?? 0}`;
    const defenceLine = `Def ${stats.defence_stab ?? 0}/${stats.defence_slash ?? 0}/${
      stats.defence_crush ?? 0
    }/${stats.defence_ranged ?? 0}/${stats.defence_magic ?? 0}`;
    const strengthLine = `Str ${stats.melee_strength ?? 0} | Rng ${
      stats.ranged_strength ?? 0
    } | Mag ${stats.magic_damage ?? 0}`;
    const speedLine =
      item.slot === "weapon" && stats.attack_speed ? `Spd ${stats.attack_speed}` : null;
    return { attackLine, defenceLine, strengthLine, speedLine };
  }
  return (
    <section className="panel stack full">
      <div className="panel-title">Results</div>
      <div className="meta-bar">
        <div className="pill">Target: {selectedMonsterName || `#${monsterId}`}</div>
        <div className="pill">Style: {metaStyle}</div>
        <div className="pill">Attack style: {attackStyle || "Auto"}</div>
        <div className="pill">Bank items: {bankCount}</div>
        <div className="pill">Loadout: {loadoutCount} slots</div>
        <div className="pill">Upgrades: {upgradeCount}</div>
      </div>
      <div className="grid three metrics">
        <Metric
          label="Hit chance"
          value={metrics ? `${(metrics.hitChance * 100).toFixed(1)}%` : "-"}
        />
        <Metric label="Max hit" value={metrics ? metrics.maxHit : "-"} />
        <Metric label="DPS (est)" value={metrics ? metrics.dps.toFixed(3) : "-"} />
      </div>
      <div className="grid two">
        <div className="stack">
          <div className="panel-subtitle">Best loadout</div>
          <div className="equip-grid">
            {EQUIP_AREAS.map(({ slot, area }) => {
              const entry = loadout.find((l) => l.slot === slot);
              const emptyIcon = SLOT_ICONS[slot];
              return (
                <div
                  key={slot}
                  className={`equip-slot ${entry ? "" : "empty"}`}
                  style={{ gridArea: area }}
                >
                  {entry?.item.icon ? (
                    <img src={entry.item.icon} alt={entry.item.name} />
                  ) : entry ? (
                    <div className="muted small">{entry.item.name}</div>
                  ) : emptyIcon ? (
                    <img
                      className="slot-icon"
                      src={emptyIcon}
                      alt={`${slot} slot`}
                      loading="lazy"
                    />
                  ) : (
                    <div className="muted small">{slot}</div>
                  )}
                  {entry && (
                    <div className="equip-tooltip">
                      <div className="strong small">{entry.item.name}</div>
                      {(() => {
                        const tooltip = tooltipStats(entry.item);
                        return (
                          <>
                            <div className="muted small">{tooltip.attackLine}</div>
                            <div className="muted small">{tooltip.defenceLine}</div>
                            <div className="muted small">{tooltip.strengthLine}</div>
                            {tooltip.speedLine && (
                              <div className="muted small">{tooltip.speedLine}</div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="stack">
          <div className="panel-subtitle">Upgrades</div>
          <div className="row">
            <button
              className={`button ghost tiny ${upgradeView === "slot" ? "active" : ""}`}
              onClick={() => setUpgradeView("slot")}
            >
              Top 3 per slot
            </button>
            <button
              className={`button ghost tiny ${upgradeView === "overall" ? "active" : ""}`}
              onClick={() => setUpgradeView("overall")}
            >
              Top 15 overall
            </button>
          </div>
          <div className="list scrollable">
            {upgradeView === "overall" ? (
              <>
                {topOverall.length === 0 && <div className="muted small">No upgrades found.</div>}
                {topOverall.map((u) => {
                  const currentSummary = statSummary(u.currentItem);
                  const upgradeSummary = statSummary(u.upgradeItem);
                  const hitChance = formatHitChance(u.hitChanceDelta);
                  return (
                    <div className="card" key={`${u.slot}-${u.upgradeItem.id}`}>
                      <div className="row space">
                        <span className="pill">{u.slot.toUpperCase()}</span>
                        <span className="pill success">
                          {u.dpsGain != null
                            ? `+${u.dpsGain.toFixed(3)} DPS`
                            : `+${u.gain.toFixed(2)} score`}
                        </span>
                      </div>
                      <div className="muted small">
                        Current: {u.currentItem ? u.currentItem.name : "Empty"}
                      </div>
                      <div className="upgrade-compare">
                        <div className="compare-row">
                          <span className="muted small">Atk {currentSummary.attack}</span>
                          <span className="muted small">
                            {currentSummary.label} {currentSummary.strength}
                          </span>
                          {currentSummary.speed != null && (
                            <span className="muted small">Spd {currentSummary.speed}</span>
                          )}
                        </div>
                      </div>
                      <div className="strong">{u.upgradeItem.name}</div>
                      <div className="upgrade-compare">
                        <div className="compare-row">
                          <span className="muted small">Atk {upgradeSummary.attack}</span>
                          <span className="muted small">
                            {upgradeSummary.label} {upgradeSummary.strength}
                          </span>
                          {upgradeSummary.speed != null && (
                            <span className="muted small">Spd {upgradeSummary.speed}</span>
                          )}
                        </div>
                      </div>
                      <div className="muted small">#{u.upgradeItem.id}</div>
                      <div className="muted small">
                        Cost: {u.cost != null ? `${u.cost.toLocaleString()} gp` : "unknown"}
                        {u.efficiency != null
                          ? ` | DPS/1B gp: ${(u.efficiency * 1_000_000_000).toFixed(2)}`
                          : ""}
                        {hitChance ? ` | ${hitChance}` : ""}
                      </div>
                    </div>
                  );
                })}
              </>
            ) : (
              <>
                {!hasUpgrades && <div className="muted small">No upgrades found.</div>}
                {slotOrder.map((slot) => {
                  const upgradesForSlot = upgradesBySlot[slot] ?? [];
                  if (upgradesForSlot.length === 0) return null;
                  return (
                    <div className="card stack" key={slot}>
                      <div className="row space">
                        <span className="pill">{slot.toUpperCase()}</span>
                        <span className="muted small">{upgradesForSlot.length} option(s)</span>
                      </div>
                      {upgradesForSlot.map((u) => {
                        const currentSummary = statSummary(u.currentItem);
                        const upgradeSummary = statSummary(u.upgradeItem);
                        const hitChance = formatHitChance(u.hitChanceDelta);
                        return (
                          <div className="card" key={`${u.slot}-${u.upgradeItem.id}`}>
                            <div className="row space">
                              <span className="pill success">
                                {u.dpsGain != null
                                  ? `+${u.dpsGain.toFixed(3)} DPS`
                                  : `+${u.gain.toFixed(2)} score`}
                              </span>
                              {hitChance && <span className="pill">{hitChance}</span>}
                            </div>
                            <div className="compare-grid">
                              <div>
                                <div className="muted small">Current</div>
                                <div className="strong small">
                                  {u.currentItem ? u.currentItem.name : "Empty"}
                                </div>
                                <div className="muted small">
                                  Atk {currentSummary.attack} | {currentSummary.label}{" "}
                                  {currentSummary.strength}
                                </div>
                                {currentSummary.speed != null && (
                                  <div className="muted small">Spd {currentSummary.speed}</div>
                                )}
                              </div>
                              <div>
                                <div className="muted small">Upgrade</div>
                                <div className="strong small">{u.upgradeItem.name}</div>
                                <div className="muted small">
                                  Atk {upgradeSummary.attack} | {upgradeSummary.label}{" "}
                                  {upgradeSummary.strength}
                                </div>
                                {upgradeSummary.speed != null && (
                                  <div className="muted small">Spd {upgradeSummary.speed}</div>
                                )}
                              </div>
                            </div>
                            <div className="muted small">#{u.upgradeItem.id}</div>
                            <div className="muted small">
                              Cost: {u.cost != null ? `${u.cost.toLocaleString()} gp` : "unknown"}
                              {u.efficiency != null
                                ? ` | DPS/1B gp: ${(u.efficiency * 1_000_000_000).toFixed(2)}`
                                : ""}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric">
      <div className="muted small">{label}</div>
      <div className="strong" style={{ fontSize: 18 }}>
        {value}
      </div>
    </div>
  );
}
