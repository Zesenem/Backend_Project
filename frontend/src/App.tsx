import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
import logoMark from "./assets/logo.png";
import type { AttackStyle, CombatStyle } from "./types";
import { AuthModal } from "./components/AuthModal";
import { MonsterPicker } from "./components/MonsterPicker";
import { PlayerForm } from "./components/PlayerForm";
import { BankManager } from "./components/BankManager";
import { Results } from "./components/Results";
import { BudgetPanel } from "./components/BudgetPanel";
import { useAuth } from "./hooks/useAuth";
import { useMonsters } from "./hooks/useMonsters";
import { useBank } from "./hooks/useBank";
import { useCalculator } from "./hooks/useCalculator";
import { usePlayerStats } from "./hooks/usePlayerStats";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:3333";

function App() {
  const apiBase = useMemo(
    () => localStorage.getItem("gearsage-api-base") ?? API_BASE,
    []
  );
  const [combatStyle, setCombatStyle] = useState<CombatStyle>("SLASH");
  const [attackStyle, setAttackStyle] = useState<AttackStyle>("");

  const [error, setError] = useState<string | null>(null);
  const [budget, setBudget] = useState<number | "">("");
  const [toast, setToast] = useState<string | null>(null);

  const flashToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  }, []);

  const {
    user,
    accessToken,
    showAuthModal,
    setShowAuthModal,
    authMode,
    setAuthMode,
    email,
    setEmail,
    password,
    setPassword,
    authError,
    authLoading,
    authSubmit,
    logout,
    savePlayerName,
  } = useAuth({ apiBase, onToast: flashToast });

  const {
    stats,
    setStats,
    onSlayerTask,
    setOnSlayerTask,
    targetIsUndead,
    setTargetIsUndead,
    fetchWiseOldMan,
  } = usePlayerStats({
    onError: setError,
    accessToken,
    user,
    savePlayerName,
  });

  const {
    monsterId,
    monsterQuery,
    setMonsterQuery,
    monsterOptions,
    selectedMonsterName,
    selectedMonsterStats,
    monsterError,
    monsterSearching,
    searchMonstersRemote,
    selectMonster,
  } = useMonsters(apiBase, 657);

  const {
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
  } = useBank({ apiBase, user, accessToken, onToast: flashToast, onError: setError });

  const { loadingCalc, loadout, upgrades, metrics, runCalculator } = useCalculator({
    apiBase,
    bankArray,
    userId: user?.userId,
    accessToken,
    monsterId,
    combatStyle,
    attackStyle,
    stats,
    onSlayerTask,
    targetIsUndead,
    onError: setError,
  });

  const metaStyle = combatStyle.toLowerCase();
  const loadoutCount = loadout.length;
  const upgradeCount = upgrades.length;

  useEffect(() => {
    if (!accessToken || !user?.userId) return;
    void fetchRemoteBank(accessToken, user.userId);
  }, [accessToken, fetchRemoteBank, user?.userId]);

  return (
    <div className="page">
      {toast && <div className="toast success">{toast}</div>}
      <header className="header">
        <div className="header-content">
          <div>
            <div className="brand">
              <img src={logoMark} alt="GearSage" className="brand-logo" />
              <div className="brand-text">
                <div className="subtitle">Loadout Optimizer</div>
              </div>
            </div>
            <div className="muted small">
              Dial in your stats, bank, and target to see the best gear and upgrades.
            </div>
          </div>
          <div className="row header-actions">
            {user?.playerName && <div className="pill">Hello, {user.playerName}!</div>}
            {user ? (
              <button className="button ghost" onClick={logout}>
                Logout
              </button>
            ) : (
              <button className="button ghost" onClick={() => setShowAuthModal(true)}>
                Login / Register
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="layout">
        <div className="stack">
          <MonsterPicker
            monsterQuery={monsterQuery}
            setMonsterQuery={setMonsterQuery}
            monsterOptions={monsterOptions}
            selectedMonsterName={selectedMonsterName}
            selectedMonsterId={monsterId}
            selectedMonsterStats={selectedMonsterStats}
            monsterError={monsterError}
            monsterSearching={monsterSearching}
            onSearch={searchMonstersRemote}
            onSelect={selectMonster}
          />

          <PlayerForm
            combatStyle={combatStyle}
            setCombatStyle={setCombatStyle}
            attackStyle={attackStyle}
            setAttackStyle={setAttackStyle}
            stats={stats}
            setStats={setStats}
            onSlayerTask={onSlayerTask}
            setOnSlayerTask={setOnSlayerTask}
            targetIsUndead={targetIsUndead}
            setTargetIsUndead={setTargetIsUndead}
            fetchWiseOldMan={fetchWiseOldMan}
            defaultUsername={user?.playerName ?? ""}
          />
        </div>

        <div className="stack">
          <BankManager
            bankArray={bankArray}
            removeFromBank={removeFromBank}
            importSummary={importSummary}
            showImport={showImport}
            setShowImport={setShowImport}
            importText={importText}
            setImportText={setImportText}
            importBankFromText={importBankFromText}
            onClearBank={clearBank}
            canSaveBank={Boolean(user && accessToken)}
            onSaveBank={syncBankToServer}
            canLoadBank={Boolean(user && accessToken)}
            onLoadBank={loadBankFromServer}
          />
          <BudgetPanel budget={budget} setBudget={setBudget} />
          <button className="button full" onClick={runCalculator} disabled={loadingCalc}>
            {loadingCalc ? "Calculating..." : "Run Calculator"}
          </button>
          {error && <div className="error">{error}</div>}
        </div>

        <div className="stack">
          <Results
            selectedMonsterName={selectedMonsterName}
            monsterId={monsterId}
            metaStyle={metaStyle}
            attackStyle={attackStyle}
            bankCount={bankArray.length}
            loadoutCount={loadoutCount}
            upgradeCount={upgradeCount}
            metrics={metrics}
            loadout={loadout}
            upgrades={upgrades}
            budget={budget}
          />
        </div>
      </main>

      <AuthModal
        open={showAuthModal}
        authMode={authMode}
        setAuthMode={setAuthMode}
        email={email}
        password={password}
        setEmail={setEmail}
        setPassword={setPassword}
        authLoading={authLoading}
        authError={authError}
        onSubmit={authSubmit}
        onLogout={logout}
        onClose={() => setShowAuthModal(false)}
        user={user}
      />
    </div>
  );
}

export default App;
