import type { Item } from "../types";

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

interface BankManagerProps {
  bankArray: BankEntry[];
  removeFromBank: (id: number) => void;
  importSummary: ImportSummary | null;
  showImport: boolean;
  setShowImport: (v: boolean) => void;
  importText: string;
  setImportText: (v: string) => void;
  importBankFromText: () => Promise<void>;
  onClearBank: () => void;
  canSaveBank: boolean;
  onSaveBank: () => void;
  canLoadBank: boolean;
  onLoadBank: () => void;
}

export function BankManager({
  bankArray,
  removeFromBank,
  importSummary,
  showImport,
  setShowImport,
  importText,
  setImportText,
  importBankFromText,
  onClearBank,
  canSaveBank,
  onSaveBank,
  canLoadBank,
  onLoadBank,
}: BankManagerProps) {
  return (
    <section className="panel stack">
      <div className="panel-title">Bank</div>
      <div className="stack">
        <div className="panel-subtitle">Current bank</div>
        <div className="list scrollable">
          {bankArray.length === 0 && <div className="muted small">No items added.</div>}
          {bankArray.map((entry) => (
            <div className="card row" key={entry.item.id}>
              <div>
                <div className="strong">{entry.item.name}</div>
                <div className="muted small">
                  #{entry.item.id} | Slot: {entry.item.slot}
                </div>
                <div className="muted small">Qty: {entry.quantity}</div>
              </div>
              <button className="button ghost" onClick={() => removeFromBank(entry.item.id)}>
                Remove
              </button>
            </div>
          ))}
        </div>
        <div className="row space">
          <div className="muted small">
            {importSummary ? (
              <>
                Imported {importSummary.imported}. Missing IDs: {importSummary.missingIds.slice(0, 5).join(", ") || "none"}
                {importSummary.missingIds.length > 5 ? "..." : ""}. Non-combat skipped: {importSummary.skippedNonCombat}. Special
                skipped: {importSummary.skippedSpecial}.
              </>
            ) : (
              "Import your bank from a paste or load your saved bank."
            )}
          </div>
          <div className="row">
            <button className="button ghost" onClick={() => setShowImport(true)}>
              Import bank (paste)
            </button>
            {canLoadBank && (
              <button className="button ghost" onClick={onLoadBank}>
                Load saved bank
              </button>
            )}
            <button className="button ghost" onClick={onClearBank} disabled={bankArray.length === 0}>
              Clear bank
            </button>
            <button
              className="button"
              onClick={onSaveBank}
              disabled={!canSaveBank || bankArray.length === 0}
            >
              Save bank
            </button>
          </div>
        </div>
      </div>

      {showImport && (
        <div className="modal">
          <div className="modal-body">
            <div className="row space">
              <div className="panel-title">Import bank</div>
              <button className="button ghost" onClick={() => setShowImport(false)}>
                Close
              </button>
            </div>
            <div className="muted small" style={{ marginBottom: 6 }}>
              Paste rows exported from the bank memory plugin (columns: item id, name, quantity).
            </div>
            <textarea
              className="input"
              style={{ minHeight: 140, fontFamily: "monospace" }}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
            <button className="button" onClick={importBankFromText}>
              Import
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
