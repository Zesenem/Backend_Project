import { useCallback, useState } from "react";
import type { AttackStyle, CombatStyle, Item, LoadoutEntry, Metrics, Upgrade } from "../types";

type PlayerStats = {
  attack: number;
  strength: number;
  defence: number;
  ranged: number;
  magic: number;
  prayer: number;
};

interface UseCalculatorOptions {
  apiBase: string;
  bankArray: { item: Item; quantity: number }[];
  userId?: string;
  accessToken?: string | null;
  monsterId: number;
  combatStyle: CombatStyle;
  attackStyle: AttackStyle;
  stats: PlayerStats;
  onSlayerTask: boolean;
  targetIsUndead: boolean;
  onError: (message: string | null) => void;
}

export function useCalculator({
  apiBase,
  bankArray,
  userId,
  accessToken,
  monsterId,
  combatStyle,
  attackStyle,
  stats,
  onSlayerTask,
  targetIsUndead,
  onError,
}: UseCalculatorOptions) {
  const [loadingCalc, setLoadingCalc] = useState(false);
  const [loadout, setLoadout] = useState<LoadoutEntry[]>([]);
  const [upgrades, setUpgrades] = useState<Upgrade[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);

  const runCalculator = useCallback(async () => {
    onError(null);
    setLoadingCalc(true);
    setLoadout([]);
    setUpgrades([]);
    setMetrics(null);

    if (bankArray.length === 0) {
      onError("Add at least one combat item to your bank or import your bank.");
      setLoadingCalc(false);
      return;
    }

    const body = {
      monsterId,
      combatStyle,
      attackStyle: attackStyle || undefined,
      stats,
      bank: bankArray.map((b) => ({ itemId: b.item.id, quantity: b.quantity })),
      userId,
      context: {
        onSlayerTask,
        targetIsUndead,
      },
    };

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      const res = await fetch(`${apiBase}/calculator/loadout`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Request failed (${res.status})`);
      }
      const data = await res.json();
      setLoadout(data.result.loadout ?? []);
      setUpgrades(data.result.upgrades ?? []);
      setMetrics(data.result.metrics ?? null);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Calculation failed";
      onError(message);
    } finally {
      setLoadingCalc(false);
    }
  }, [
    accessToken,
    apiBase,
    attackStyle,
    bankArray,
    combatStyle,
    monsterId,
    onError,
    onSlayerTask,
    stats,
    targetIsUndead,
    userId,
  ]);

  return {
    loadingCalc,
    loadout,
    upgrades,
    metrics,
    runCalculator,
  };
}
