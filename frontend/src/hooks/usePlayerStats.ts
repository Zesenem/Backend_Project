import { useCallback, useState } from "react";
import type { AuthUser } from "../types";

const DEFAULT_STATS = {
  attack: 75,
  strength: 75,
  defence: 70,
  ranged: 75,
  magic: 75,
  prayer: 70,
};

interface UsePlayerStatsOptions {
  onError: (message: string | null) => void;
  accessToken?: string | null;
  user?: AuthUser | null;
  savePlayerName: (name: string) => Promise<void>;
}

export function usePlayerStats({
  onError,
  accessToken,
  user,
  savePlayerName,
}: UsePlayerStatsOptions) {
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [onSlayerTask, setOnSlayerTask] = useState(false);
  const [targetIsUndead, setTargetIsUndead] = useState(false);

  const fetchWiseOldMan = useCallback(
    async (username: string) => {
      if (!username.trim()) return;
      onError(null);
      try {
        const res = await fetch(
          `https://api.wiseoldman.net/v2/players/${encodeURIComponent(username)}`
        );
        if (!res.ok) throw new Error(`Wise Old Man lookup failed (${res.status})`);
        const data = await res.json();
        const skills = data?.latestSnapshot?.data?.skills;
        setStats((prev) => ({
          ...prev,
          attack: skills?.attack?.level ?? prev.attack,
          strength: skills?.strength?.level ?? prev.strength,
          defence: skills?.defence?.level ?? prev.defence,
          ranged: skills?.ranged?.level ?? prev.ranged,
          magic: skills?.magic?.level ?? prev.magic,
          prayer: skills?.prayer?.level ?? prev.prayer,
        }));
        if (accessToken && user) {
          await savePlayerName(username);
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : "Failed to fetch player stats";
        onError(message);
      }
    },
    [accessToken, onError, savePlayerName, user]
  );

  return {
    stats,
    setStats,
    onSlayerTask,
    setOnSlayerTask,
    targetIsUndead,
    setTargetIsUndead,
    fetchWiseOldMan,
  };
}
