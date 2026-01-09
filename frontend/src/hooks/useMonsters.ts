import { useCallback, useEffect, useState } from "react";
import type { MonsterSummary } from "../types";

interface UseMonstersResult {
  monsterId: number;
  setMonsterId: (id: number) => void;
  monsterQuery: string;
  setMonsterQuery: (value: string) => void;
  monsterOptions: MonsterSummary[];
  selectedMonsterName: string;
  selectedMonsterStats: MonsterSummary | null;
  monsterError: string | null;
  monsterSearching: boolean;
  searchMonstersRemote: () => Promise<void>;
  selectMonster: (monster: MonsterSummary) => void;
}

export function useMonsters(apiBase: string, initialMonsterId: number): UseMonstersResult {
  const [monsterId, setMonsterId] = useState(initialMonsterId);
  const [monsterQuery, setMonsterQuery] = useState("");
  const [monsterOptions, setMonsterOptions] = useState<MonsterSummary[]>([]);
  const [monsterList, setMonsterList] = useState<MonsterSummary[]>([]);
  const [monsterSearching, setMonsterSearching] = useState(false);
  const [monsterError, setMonsterError] = useState<string | null>(null);
  const [selectedMonsterName, setSelectedMonsterName] = useState<string>("");
  const [selectedMonsterStats, setSelectedMonsterStats] = useState<MonsterSummary | null>(null);

  const searchMonstersRemote = useCallback(async () => {
    setMonsterSearching(true);
    try {
      const res = await fetch(`${apiBase}/monsters?q=${encodeURIComponent(monsterQuery)}&limit=10`);
      const data = await res.json();
      setMonsterOptions(data.monsters ?? []);
      setMonsterError(null);
    } catch {
      setMonsterOptions([]);
      setMonsterError("Could not search monsters.");
    } finally {
      setMonsterSearching(false);
    }
  }, [apiBase, monsterQuery]);

  const selectMonster = useCallback((monster: MonsterSummary) => {
    setMonsterId(monster.id);
    setMonsterQuery(monster.name);
    setSelectedMonsterName(monster.name);
    setSelectedMonsterStats(monster);
    setMonsterOptions([]);
    setMonsterError(null);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${apiBase}/monsters`);
        if (!res.ok) return;
        const data = await res.json();
        if (data?.monsters?.length) {
          setMonsterList(data.monsters);
          const existing = data.monsters.find((m: MonsterSummary) => m.id === monsterId);
          if (existing) {
            setSelectedMonsterName(existing.name);
            setSelectedMonsterStats(existing);
          }
        }
      } catch {
        /* ignore */
      }
    })();
  }, [apiBase, monsterId]);

  useEffect(() => {
    const handle = setTimeout(() => {
      const normalizedQuery = monsterQuery.trim().toLowerCase();
      const normalizedSelected = selectedMonsterName.trim().toLowerCase();
      if (normalizedQuery.length >= 2) {
        if (normalizedQuery === normalizedSelected) {
          setMonsterOptions([]);
          return;
        }
        const local = monsterList
          .filter((m) => m.name.toLowerCase().includes(monsterQuery.toLowerCase()))
          .slice(0, 10);
        if (local.length > 0) {
          setMonsterOptions(local);
          setMonsterError(null);
        } else {
          searchMonstersRemote();
        }
      } else {
        setMonsterOptions([]);
      }
    }, 200);
    return () => clearTimeout(handle);
  }, [monsterQuery, monsterList, searchMonstersRemote, selectedMonsterName]);

  return {
    monsterId,
    setMonsterId,
    monsterQuery,
    setMonsterQuery,
    monsterOptions,
    selectedMonsterName,
    selectedMonsterStats,
    monsterError,
    monsterSearching,
    searchMonstersRemote,
    selectMonster,
  };
}
