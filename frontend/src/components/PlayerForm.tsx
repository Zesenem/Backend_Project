import type { AttackStyle, CombatStyle } from "../types";
import { attackStyleOptionsFor } from "../utils";
import { WiseOldMan } from "./WiseOldMan";

interface PlayerFormProps {
  combatStyle: CombatStyle;
  setCombatStyle: (v: CombatStyle) => void;
  attackStyle: AttackStyle;
  setAttackStyle: (v: AttackStyle) => void;
  stats: {
    attack: number;
    strength: number;
    defence: number;
    ranged: number;
    magic: number;
    prayer: number;
  };
  setStats: (s: PlayerFormProps["stats"]) => void;
  onSlayerTask: boolean;
  setOnSlayerTask: (v: boolean) => void;
  targetIsUndead: boolean;
  setTargetIsUndead: (v: boolean) => void;
  fetchWiseOldMan: (username: string) => Promise<void>;
  defaultUsername?: string;
}

export function PlayerForm({
  combatStyle,
  setCombatStyle,
  attackStyle,
  setAttackStyle,
  stats,
  setStats,
  onSlayerTask,
  setOnSlayerTask,
  targetIsUndead,
  setTargetIsUndead,
  fetchWiseOldMan,
  defaultUsername,
}: PlayerFormProps) {
  const statIcons: Record<string, string> = {
    attack:
      "https://oldschool.runescape.wiki/images/thumb/f/fe/Attack_icon.png/21px-Attack_icon.png?b4bce",
    strength: "https://oldschool.runescape.wiki/images/1/1b/Strength_icon.png?e6e0c",
    defence: "https://oldschool.runescape.wiki/images/b/b7/Defence_icon.png?ca0cd",
    ranged:
      "https://oldschool.runescape.wiki/images/thumb/1/19/Ranged_icon.png/21px-Ranged_icon.png?01b0e",
    magic:
      "https://oldschool.runescape.wiki/images/thumb/5/5c/Magic_icon.png/21px-Magic_icon.png?334cf",
    prayer:
      "https://oldschool.runescape.wiki/images/thumb/f/f2/Prayer_icon.png/21px-Prayer_icon.png?ca0dc",
  };
  const styleOptions: { value: CombatStyle; label: string; icon: string }[] = [
    {
      value: "SLASH",
      label: "Slash",
      icon: "https://oldschool.runescape.wiki/images/Steel_scimitar.png?0395b",
    },
    {
      value: "STAB",
      label: "Stab",
      icon: "https://oldschool.runescape.wiki/images/Steel_dagger.png?f410d",
    },
    {
      value: "CRUSH",
      label: "Crush",
      icon: "https://oldschool.runescape.wiki/images/Steel_warhammer.png?1a4de",
    },
    {
      value: "RANGED",
      label: "Ranged",
      icon: "https://oldschool.runescape.wiki/images/thumb/1/19/Ranged_icon.png/21px-Ranged_icon.png?01b0e",
    },
    {
      value: "MAGIC",
      label: "Magic",
      icon: "https://oldschool.runescape.wiki/images/thumb/5/5c/Magic_icon.png/21px-Magic_icon.png?334cf",
    },
  ];

  function handleStyleChange(style: CombatStyle) {
    setCombatStyle(style);
    const options = attackStyleOptionsFor(style);
    if (!options.includes(attackStyle)) setAttackStyle(options[0] ?? "");
  }

  return (
    <section className="panel stack">
      <div className="panel-title">Player</div>
      <label className="field">
        <span>Combat Style</span>
        <div className="style-toggle">
          {styleOptions.map((style) => (
            <button
              key={style.value}
              type="button"
              className={`style-button ${combatStyle === style.value ? "active" : ""}`}
              onClick={() => handleStyleChange(style.value)}
            >
              <img src={style.icon} alt="" loading="lazy" />
              <span>{style.label}</span>
            </button>
          ))}
        </div>
      </label>
      <label className="field">
        <span>Attack Style</span>
        <select
          className="input"
          value={attackStyle}
          onChange={(e) => setAttackStyle(e.target.value as AttackStyle)}
        >
          {attackStyleOptionsFor(combatStyle).map((opt) => (
            <option value={opt} key={opt || "auto"}>
              {opt === "" ? "Auto" : opt.charAt(0) + opt.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </label>
      <div className="grid two">
        {(["attack", "strength", "defence", "ranged", "magic", "prayer"] as const).map((k) => (
          <label className="field" key={k}>
            <span className="stat-label">
              <img className="stat-icon" src={statIcons[k]} alt="" loading="lazy" />
              {k[0].toUpperCase() + k.slice(1)}
            </span>
            <input
              type="number"
              className="input"
              value={stats[k]}
              onChange={(e) => setStats({ ...stats, [k]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      <WiseOldMan fetchStats={fetchWiseOldMan} defaultUsername={defaultUsername} variant="inline" />
      <div className="row">
        <label className="row muted">
          <input
            type="checkbox"
            checked={onSlayerTask}
            onChange={(e) => setOnSlayerTask(e.target.checked)}
          />
          On slayer task
        </label>
        <label className="row muted">
          <input
            type="checkbox"
            checked={targetIsUndead}
            onChange={(e) => setTargetIsUndead(e.target.checked)}
          />
          Target is undead
        </label>
      </div>
    </section>
  );
}
