import { useCallback, useMemo, useState } from "react";
import type { AuthUser, Item } from "../types";

interface BankEntry {
  item: Item;
  quantity: number;
}

interface ImportSummary {
  imported: number;
  skippedMissing: number;
  skippedNonCombat: number;
  skippedSpecial: number;
  missingIds: number[];
}

interface UseBankOptions {
  apiBase: string;
  user: AuthUser | null;
  accessToken: string | null;
  onToast: (message: string) => void;
  onError: (message: string | null) => void;
}

const COMBAT_SLOTS = [
  "head",
  "cape",
  "neck",
  "ammo",
  "weapon",
  "shield",
  "body",
  "legs",
  "hands",
  "feet",
  "ring",
];
const SPECIAL_EXCLUDE = [/corrupted/i, /perfected/i, /attuned/i];

export function useBank({ apiBase, user, accessToken, onToast, onError }: UseBankOptions) {
  const [bank, setBank] = useState<Map<number, BankEntry>>(new Map());
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);

  const bankArray = useMemo(() => Array.from(bank.values()), [bank]);

  const fetchRemoteBank = useCallback(
    async (token: string, userId: string) => {
      try {
        const res = await fetch(`${apiBase}/users/${userId}/bank`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (Array.isArray(data.bank)) {
          const next = new Map<number, BankEntry>();
          data.bank.forEach((b: { item: Item; quantity: number }) => {
            if (b.item) next.set(b.item.id, { item: b.item, quantity: b.quantity });
          });
          setBank(next);
        }
        return true;
      } catch {
        return false;
      }
    },
    [apiBase]
  );

  const removeFromBank = useCallback((id: number) => {
    setBank((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const clearBank = useCallback(() => setBank(new Map()), []);

  const syncBankToServer = useCallback(
    async (entriesOverride?: BankEntry[]) => {
      if (!user || !accessToken) {
        onToast("Sign in to save your bank.");
        return;
      }
      const entries = entriesOverride ?? bankArray;
      if (entries.length === 0) {
        onToast("No bank items to save.");
        return;
      }
      try {
        const res = await fetch(`${apiBase}/users/${user.userId}/bank`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          credentials: "include",
          body: JSON.stringify({
            bank: entries.map((entry) => ({
              itemId: entry.item.id,
              quantity: entry.quantity,
            })),
          }),
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || "Bank save failed");
        }
        onToast("Bank saved.");
      } catch (err) {
        const message = err instanceof Error ? err.message : "Bank save failed";
        onToast(message);
      }
    },
    [accessToken, apiBase, bankArray, onToast, user]
  );

  const loadBankFromServer = useCallback(async () => {
    if (!user || !accessToken) {
      onToast("Sign in to load your bank.");
      return;
    }
    const ok = await fetchRemoteBank(accessToken, user.userId);
    onToast(ok ? "Bank loaded." : "Bank load failed.");
  }, [accessToken, fetchRemoteBank, onToast, user]);

  const importBankFromText = useCallback(async () => {
    try {
      setImportSummary(null);
      const lines = importText.split(/\r?\n/).filter((line) => line.trim().length > 0);
      const parsed = lines
        .map((line) => {
          const parts = line.split(/\t|,/).map((part) => part.trim());
          if (parts.length < 2) return null;
          const itemId = Number(parts[0]);
          const quantity = Number(parts[2] ?? parts[1]) || 1;
          return { itemId, quantity };
        })
        .filter(
          (row): row is { itemId: number; quantity: number } => !!row && !Number.isNaN(row.itemId)
        );

      if (parsed.length === 0) throw new Error("No valid rows found.");

      const uniqueIds = Array.from(new Set(parsed.map((p) => p.itemId)));
      const fetched: Item[] = [];
      let skippedMissing = 0;
      const missingIds: number[] = [];
      for (const id of uniqueIds) {
        try {
          const res = await fetch(`${apiBase}/items/${id}`);
          if (!res.ok) continue;
          const data = await res.json();
          if (data?.item) fetched.push(data.item);
          else skippedMissing++;
        } catch {
          /* ignore */
        }
      }
      if (fetched.length === 0) throw new Error("No items could be resolved from IDs.");

      const nextBank = new Map(bank);
      let imported = 0;
      let skippedNonCombat = 0;
      let skippedSpecial = 0;
      for (const row of parsed) {
        const item = fetched.find((f) => f.id === row.itemId);
        if (!item) {
          missingIds.push(row.itemId);
          continue;
        }
        if (!COMBAT_SLOTS.includes(item.slot)) {
          skippedNonCombat++;
          continue;
        }
        if (SPECIAL_EXCLUDE.some((rx) => rx.test(item.name))) {
          skippedSpecial++;
          continue;
        }
        nextBank.set(item.id, { item, quantity: row.quantity });
        imported++;
      }
      setImportSummary({
        imported,
        skippedMissing,
        skippedNonCombat,
        skippedSpecial,
        missingIds,
      });
      setBank(nextBank);
      if (user && accessToken) {
        await syncBankToServer(Array.from(nextBank.values()));
      }
      setShowImport(false);
      setImportText("");
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to import bank";
      onError(message);
    }
  }, [accessToken, apiBase, bank, importText, onError, syncBankToServer, user]);

  return {
    bank,
    bankArray,
    showImport,
    setShowImport,
    importText,
    setImportText,
    importSummary,
    removeFromBank,
    clearBank,
    importBankFromText,
    syncBankToServer,
    loadBankFromServer,
    fetchRemoteBank,
  };
}
