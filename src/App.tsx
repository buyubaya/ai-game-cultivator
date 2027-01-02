import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, FileDown, PawPrint, ScrollText, Shield, SlidersHorizontal, Sparkles, Swords } from 'lucide-react';
import {
  BUILD_PRESETS,
  DEFAULT_BOSS_BUILD,
  FORMULA_PRESETS,
} from './data/skills';
import {
  AppTab,
  AutoTuneChange,
  AutoTuneRoundSummary,
  BalanceExportPayload,
  BatchSimulationResult,
  BattleResult,
  BuildConfig,
  FormulaRules,
  SkillOverrides,
  TunableSkillParams,
} from './types/game';
import { GameMode, RoguelikeMetaStats, RoguelikeRunState } from './types/story';
import { DEFAULT_STORY_DATA } from './engine/storyParser';
import {
  createNewRun,
  loadMetaStats,
  loadSavedRun,
  saveRun,
} from './engine/roguelike';
import { runAutoTune } from '../cores/fine-tunes/autotune';
import { ArenaView } from './components/ArenaView';
import { SimulationView } from './components/SimulationView';
import { StatsConfigView } from './components/StatsConfigView';
import { ExportView } from './components/ExportView';
import { PetsView } from './components/pets/PetsView';
import { EquipmentsView } from './components/EquipmentsView';
import { UserSkillsView } from './components/UserSkillsView';
import { StartScreen } from './components/story/StartScreen';
import {
  AttributeSelectionScreen,
  CharacterCreatePayload,
} from './components/story/AttributeSelectionScreen';
import { StoryPlayingView } from './components/story/StoryPlayingView';
import { BackgroundMusic } from './components/BackgroundMusic';
import { createDefaultPetRoster, DEFAULT_PET_BALANCE_SCALES } from './data/pets';
import { resolvePetLoadout } from './engine/petResolver';
import {
  PetAutoTuneResult,
  PetBalanceScales,
  PetInstance,
  PetSkillOverrides,
} from './types/pet';
import { DEFAULT_EQUIPMENT_LOADOUT } from './data/equipments';
import type { EquipmentLoadout } from './types/equipment';

function cloneBuild(b: BuildConfig): BuildConfig {
  return { ...b, stats: { ...b.stats }, slots: [...b.slots] };
}

function cloneOverrides(o: SkillOverrides): SkillOverrides {
  const out: SkillOverrides = {};
  for (const [k, v] of Object.entries(o)) out[k] = { ...v };
  return out;
}

export default function App() {
  const [gameMode, setGameMode] = useState<GameMode>('start');
  const [runState, setRunState] = useState<RoguelikeRunState | null>(() => loadSavedRun());
  const [metaStats, setMetaStats] = useState<RoguelikeMetaStats>(() => loadMetaStats());

  useEffect(() => {
    if (runState) {
      saveRun(runState);
      if (runState.status !== 'playing') {
        setMetaStats(loadMetaStats());
      }
    }
  }, [runState]);

  useEffect(() => {
    if (gameMode === 'start') {
      setMetaStats(loadMetaStats());
    }
  }, [gameMode]);

  const [activeTab, setActiveTab] = useState<AppTab>('arena');
  const [baseMode, setBaseMode] = useState<'raw' | 'balanced'>('balanced');
  const [overrides, setOverrides] = useState<SkillOverrides>({});
  const [rules, setRules] = useState<FormulaRules>({ ...FORMULA_PRESETS.balanced });
  const [playerBuild, setPlayerBuild] = useState<BuildConfig>(() => cloneBuild(BUILD_PRESETS[0]));
  const [bossBuild, setBossBuild] = useState<BuildConfig>(() => cloneBuild(DEFAULT_BOSS_BUILD));
  const [editSlotSide, setEditSlotSide] = useState<'player' | 'enemy'>('player');
  const [restartSignal, setRestartSignal] = useState(0);

  // Simulation & Snapshot A/B state
  const [lastSim, setLastSim] = useState<BatchSimulationResult | null>(null);
  const [snapshotA, setSnapshotA] = useState<BatchSimulationResult | null>(null);
  const [, setLastBattle] = useState<BattleResult | null>(null);

  // Auto-Tune state + rollback snapshots
  const [preAutoTune, setPreAutoTune] = useState<{
    overrides: SkillOverrides;
    rules: FormulaRules;
  } | null>(null);
  const [autoTuneChanges, setAutoTuneChanges] = useState<AutoTuneChange[]>([]);
  const [autoTuneRounds, setAutoTuneRounds] = useState<AutoTuneRoundSummary[]>([]);
  const [autoTuneConverged, setAutoTuneConverged] = useState<boolean | null>(null);

  // Linh Thú (Pet) Test Mode state (persisted locally, isolated from Story Mode)
  const [petRoster, setPetRoster] = useState<PetInstance[]>(() => {
    try {
      const saved = localStorage.getItem('mong_dao_pet_roster');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return createDefaultPetRoster();
  });
  const [activePetId, setActivePetId] = useState<string | null>(() => {
    try {
      return localStorage.getItem('mong_dao_active_pet') || null;
    } catch {
      return null;
    }
  });
  const [selectedPetId, setSelectedPetId] = useState<string>('pet_riceball');
  const [petOverrides, setPetOverrides] = useState<PetSkillOverrides>({});
  const [petBalanceScales, setPetBalanceScales] = useState<PetBalanceScales>({
    ...DEFAULT_PET_BALANCE_SCALES,
  });
  const [petAutoTuneResult, setPetAutoTuneResult] = useState<PetAutoTuneResult | null>(null);
  const [prePetAutoTune, setPrePetAutoTune] = useState<{
    scales: PetBalanceScales;
    overrides: PetSkillOverrides;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('mong_dao_pet_roster', JSON.stringify(petRoster));
    } catch {
      // ignore
    }
  }, [petRoster]);

  useEffect(() => {
    try {
      if (activePetId) localStorage.setItem('mong_dao_active_pet', activePetId);
      else localStorage.removeItem('mong_dao_active_pet');
    } catch {
      // ignore
    }
  }, [activePetId]);

  // Trang bị (Vũ khí / Mũ) Test Mode state (persisted locally, isolated from Story Mode)
  const [playerEquip, setPlayerEquip] = useState<EquipmentLoadout>(() => {
    try {
      const saved = localStorage.getItem('mong_dao_player_equip');
      if (saved) return { ...DEFAULT_EQUIPMENT_LOADOUT, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return { ...DEFAULT_EQUIPMENT_LOADOUT };
  });
  const [bossEquip, setBossEquip] = useState<EquipmentLoadout>(() => {
    try {
      const saved = localStorage.getItem('mong_dao_boss_equip');
      if (saved) return { ...DEFAULT_EQUIPMENT_LOADOUT, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return { ...DEFAULT_EQUIPMENT_LOADOUT };
  });

  useEffect(() => {
    try {
      localStorage.setItem('mong_dao_player_equip', JSON.stringify(playerEquip));
    } catch {
      // ignore
    }
  }, [playerEquip]);

  useEffect(() => {
    try {
      localStorage.setItem('mong_dao_boss_equip', JSON.stringify(bossEquip));
    } catch {
      // ignore
    }
  }, [bossEquip]);

  const activePetLoadout = useMemo(() => {
    if (!activePetId) return null;
    const found = petRoster.find((p) => p.speciesId === activePetId);
    return found ? resolvePetLoadout(found, petOverrides, petBalanceScales) : null;
  }, [activePetId, petRoster, petOverrides, petBalanceScales]);

  const handleUpdatePet = useCallback((updated: PetInstance) => {
    setPetRoster((prev) =>
      prev.map((p) => (p.speciesId === updated.speciesId ? updated : p))
    );
  }, []);

  const handleApplyPetAutoTune = useCallback(
    (res: PetAutoTuneResult) => {
      setPrePetAutoTune({
        scales: { ...petBalanceScales },
        overrides: { ...petOverrides },
      });
      setPetBalanceScales({ ...res.finalScales });
      setPetOverrides({ ...res.finalOverrides });
      setPetAutoTuneResult(res);
    },
    [petBalanceScales, petOverrides]
  );

  const handleRollbackPetAutoTune = useCallback(() => {
    if (!prePetAutoTune) return;
    setPetBalanceScales({ ...prePetAutoTune.scales });
    setPetOverrides({ ...prePetAutoTune.overrides });
    setPrePetAutoTune(null);
  }, [prePetAutoTune]);

  const handleChangeParam = useCallback(
    (skillId: string, field: keyof TunableSkillParams, value: number) => {
      setOverrides((prev) => ({
        ...prev,
        [skillId]: {
          ...(prev[skillId] || {}),
          [field]: value,
        },
      }));
    },
    []
  );

  const handleResetSkill = useCallback((skillId: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[skillId];
      return next;
    });
  }, []);

  const handleUpdateSlots = useCallback(
    (side: 'player' | 'enemy', slots: (string | null)[]) => {
      if (side === 'player') {
        setPlayerBuild((b) => ({ ...b, slots }));
      } else {
        setBossBuild((b) => ({ ...b, slots }));
      }
    },
    []
  );

  const handleUpdatePassive = useCallback(
    (side: 'player' | 'enemy', passiveId: string | null) => {
      if (side === 'player') {
        setPlayerBuild((b) => ({ ...b, passiveId }));
      } else {
        setBossBuild((b) => ({ ...b, passiveId }));
      }
    },
    []
  );

  const handleUpdatePlayerStats = useCallback((patch: Partial<BuildConfig['stats']>) => {
    setPlayerBuild((b) => ({ ...b, stats: { ...b.stats, ...patch } }));
  }, []);

  const handleUpdateBossStats = useCallback((patch: Partial<BuildConfig['stats']>) => {
    setBossBuild((b) => ({ ...b, stats: { ...b.stats, ...patch } }));
  }, []);

  const handleUpdateRules = useCallback((patch: Partial<FormulaRules>) => {
    setRules((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleApplyFormulaPreset = useCallback(
    (preset: 'balanced' | 'pockieNinja' | 'pockiePirates') => {
      setRules({ ...FORMULA_PRESETS[preset] });
    },
    []
  );

  const handleRunAutoTune = useCallback(
    (maxRounds: number = 6, battlesPerMatchup: number = 40) => {
      setPreAutoTune({
        overrides: cloneOverrides(overrides),
        rules: { ...rules },
      });
      const out = runAutoTune(
        bossBuild,
        baseMode,
        overrides,
        rules,
        maxRounds,
        battlesPerMatchup
      );
      setOverrides(out.finalOverrides);
      setRules(out.finalRules);
      setAutoTuneChanges(out.changes);
      setAutoTuneRounds(out.rounds);
      setAutoTuneConverged(out.converged);
      setActiveTab('simulate');
    },
    [bossBuild, baseMode, overrides, rules]
  );

  const handleRevertChange = useCallback(
    (changeId: string) => {
      const target = autoTuneChanges.find((c) => c.id === changeId);
      if (!target || target.reverted) return;
      if (target.targetType === 'rule') {
        setRules((prev) => ({
          ...prev,
          [target.field]: target.oldValue,
          presetName: 'custom',
        }));
      } else {
        setOverrides((prev) => ({
          ...prev,
          [target.targetId]: {
            ...(prev[target.targetId] || {}),
            [target.field]: target.oldValue,
          },
        }));
      }
      setAutoTuneChanges((prev) =>
        prev.map((c) => (c.id === changeId ? { ...c, reverted: true } : c))
      );
    },
    [autoTuneChanges]
  );

  const handleRollbackToRound = useCallback(
    (roundNum: number) => {
      const snap = autoTuneRounds.find((r) => r.round === roundNum);
      if (!snap) return;
      setOverrides(cloneOverrides(snap.overridesSnapshot));
      setRules({ ...snap.rulesSnapshot });
      setAutoTuneChanges((prev) =>
        prev.map((c) => (c.round > roundNum ? { ...c, reverted: true } : { ...c, reverted: false }))
      );
    },
    [autoTuneRounds]
  );

  const handleRollbackAllAutoTune = useCallback(() => {
    if (!preAutoTune) return;
    setOverrides(cloneOverrides(preAutoTune.overrides));
    setRules({ ...preAutoTune.rules });
    setAutoTuneChanges((prev) => prev.map((c) => ({ ...c, reverted: true })));
    setPreAutoTune(null);
  }, [preAutoTune]);

  const handleImportPayload = useCallback((payload: BalanceExportPayload) => {
    setBaseMode(payload.baseMode || 'balanced');
    setRules({ ...FORMULA_PRESETS.balanced, ...payload.formulaRules });
    setOverrides(payload.skillOverrides || {});
    if (payload.playerBuild) setPlayerBuild(cloneBuild(payload.playerBuild));
    if (payload.bossBuild) setBossBuild(cloneBuild(payload.bossBuild));
    if (payload.lastSimulation) setLastSim(payload.lastSimulation);
    if (Array.isArray(payload.autoTuneLog)) setAutoTuneChanges(payload.autoTuneLog);
  }, []);

  const navTabs: { id: AppTab; label: string; mobileLabel: string; icon: React.ReactNode }[] = [
    { id: 'arena', label: 'Đấu trường', mobileLabel: 'Đấu', icon: <Swords className="w-5 h-5" /> },
    { id: 'equipments', label: 'Trang bị', mobileLabel: 'Đồ', icon: <Shield className="w-5 h-5" /> },
    { id: 'skills', label: 'Kỹ năng', mobileLabel: 'Chiêu', icon: <ScrollText className="w-5 h-5" /> },
    { id: 'pets', label: 'Linh thú', mobileLabel: 'Thú', icon: <PawPrint className="w-5 h-5" /> },
    { id: 'simulate', label: 'Mô phỏng', mobileLabel: 'Test', icon: <Activity className="w-5 h-5" /> },
    { id: 'stats', label: 'Chỉ số', mobileLabel: 'Số', icon: <SlidersHorizontal className="w-5 h-5" /> },
    { id: 'export', label: 'Xuất file', mobileLabel: 'Xuất', icon: <FileDown className="w-5 h-5" /> },
  ];

  const handleConfirmCharacter = useCallback((payload: CharacterCreatePayload) => {
    const newRun = createNewRun({
      ...payload,
      storyData: DEFAULT_STORY_DATA,
    });
    saveRun(newRun);
    setRunState(newRun);
    setGameMode('story-playing');
  }, []);

  const content = (() => {
    if (gameMode === 'start') {
      return (
        <StartScreen
          onSelectMode={(mode) => setGameMode(mode)}
          onStartNewJourney={() => setGameMode('attribute-select')}
          hasExistingSave={Boolean(runState && runState.status === 'playing')}
          onContinueJourney={() => setGameMode('story-playing')}
          metaStats={metaStats}
        />
      );
    }

    if (gameMode === 'attribute-select') {
      return (
        <AttributeSelectionScreen
          onBack={() => setGameMode('start')}
          onConfirmCharacter={handleConfirmCharacter}
        />
      );
    }

    if (gameMode === 'story-playing' && runState) {
      return (
        <StoryPlayingView
          runState={runState}
          onUpdateRun={setRunState}
          onStartNewRun={() => setGameMode('attribute-select')}
          onOpenWorkbench={() => setGameMode('balance-workbench')}
          onReturnToStart={() => setGameMode('start')}
        />
      );
    }

    return (
      <div className="min-h-dvh bg-transparent text-ink-950 flex flex-col overflow-x-hidden">
        {/* Top Bar: Compact (Brand + CTA) on mobile; strict 3-zone single-row on desktop (lg+) */}
        <header className="sticky top-0 z-40 h-12 lg:h-[56px] bg-paper-card/92 backdrop-blur-md border-b border-paper-line px-4 lg:px-6 flex items-center justify-between gap-4 lg:gap-8 shadow-[0_1px_8px_rgba(36,38,34,0.06)]">
        <div className="flex items-center gap-3">
          {runState && (
            <button
              type="button"
              onClick={() => setGameMode('story-playing')}
              className="text-xs font-medium text-gold hover:underline cursor-pointer min-h-[44px] flex items-center whitespace-nowrap"
            >
              ← Quay về Cốt Truyện
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('arena')}
            className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#241F18] whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center"
          >
            Mộng Đạo Giới
          </button>
        </div>

        <nav className="hidden lg:flex items-center gap-6">
          {navTabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  active ? 'text-[#241F18] font-semibold' : 'text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                {React.isValidElement(t.icon) &&
                  React.cloneElement(t.icon as React.ReactElement<{ className?: string }>, {
                    className: 'w-4 h-4 shrink-0',
                  })}
                <span>{t.label}</span>
                {active && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-gold" />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => handleRunAutoTune(6, 40)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Auto-Tune
        </button>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 pb-20 lg:pb-4">
        {activeTab === 'arena' && (
          <div className="w-full min-w-0">
            <ArenaView
              playerBuild={playerBuild}
              bossBuild={bossBuild}
              baseMode={baseMode}
              onChangeBaseMode={setBaseMode}
              overrides={overrides}
              rules={rules}
              onSelectPreset={(preset) => setPlayerBuild(cloneBuild(preset))}
              onSelectBossPreset={(preset) => setBossBuild(cloneBuild(preset))}
              onUpdatePlayerStats={handleUpdatePlayerStats}
              onUpdateBossStats={handleUpdateBossStats}
              onBattleComplete={(res) => setLastBattle(res)}
              restartSignal={restartSignal}
              playerPetLoadout={activePetLoadout}
              playerEquipLoadout={playerEquip}
              bossEquipLoadout={bossEquip}
            />
          </div>
        )}

        {activeTab === 'equipments' && (
          <EquipmentsView
            playerBuild={playerBuild}
            bossBuild={bossBuild}
            playerEquip={playerEquip}
            bossEquip={bossEquip}
            onUpdatePlayerEquip={setPlayerEquip}
            onUpdateBossEquip={setBossEquip}
          />
        )}

        {activeTab === 'skills' && (
          <UserSkillsView
            targetSide={editSlotSide}
            onChangeTargetSide={setEditSlotSide}
            playerBuild={playerBuild}
            bossBuild={bossBuild}
            onSelectPlayerPreset={(preset) => setPlayerBuild(cloneBuild(preset))}
            onSelectBossPreset={(preset) => setBossBuild(cloneBuild(preset))}
            onUpdateSlots={handleUpdateSlots}
            onUpdatePassive={handleUpdatePassive}
            baseMode={baseMode}
            onChangeBaseMode={setBaseMode}
            overrides={overrides}
            onChangeParam={handleChangeParam}
            onResetSkill={handleResetSkill}
            rules={rules}
          />
        )}

        {activeTab === 'pets' && (
          <PetsView
            roster={petRoster}
            activePetId={activePetId}
            selectedPetId={selectedPetId}
            onSelectPetId={setSelectedPetId}
            onSetActivePetId={setActivePetId}
            onUpdatePet={handleUpdatePet}
            petOverrides={petOverrides}
            balanceScales={petBalanceScales}
            onApplyAutoTuneResult={handleApplyPetAutoTune}
            autoTuneResult={petAutoTuneResult}
            hasRollback={Boolean(prePetAutoTune)}
            onRollbackAutoTune={handleRollbackPetAutoTune}
            playerBuild={playerBuild}
            bossBuild={bossBuild}
            baseMode={baseMode}
            skillOverrides={overrides}
            rules={rules}
          />
        )}

        {activeTab === 'simulate' && (
          <SimulationView
            playerBuild={playerBuild}
            bossBuild={bossBuild}
            baseMode={baseMode}
            overrides={overrides}
            rules={rules}
            lastSim={lastSim}
            snapshotA={snapshotA}
            onSimResult={setLastSim}
            onPinSnapshot={setSnapshotA}
            onClearSnapshot={() => setSnapshotA(null)}
            onRunAutoTune={handleRunAutoTune}
            autoTuneChanges={autoTuneChanges}
            autoTuneRounds={autoTuneRounds}
            autoTuneConverged={autoTuneConverged}
            onRevertChange={handleRevertChange}
            onRollbackToRound={handleRollbackToRound}
            onRollbackAllAutoTune={handleRollbackAllAutoTune}
            hasPreAutoTuneSnapshot={Boolean(preAutoTune)}
          />
        )}

        {activeTab === 'stats' && (
          <StatsConfigView
            rules={rules}
            onUpdateRules={handleUpdateRules}
            onApplyPreset={handleApplyFormulaPreset}
          />
        )}

        {activeTab === 'export' && (
          <ExportView
            baseMode={baseMode}
            formulaRules={rules}
            skillOverrides={overrides}
            playerBuild={playerBuild}
            bossBuild={bossBuild}
            lastSimulation={lastSim}
            autoTuneLog={autoTuneChanges}
            onImportPayload={handleImportPayload}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#CFC3AA] bg-[#EFE9DA]/60 px-4 lg:px-6 py-3 mb-14 lg:mb-0 text-[11px] text-[#5B5244] flex flex-wrap items-center justify-between gap-2">
        <span>Mộng Đạo Giới · Text-based Roguelike Offline · Lấy cảm hứng từ 1in8b & Vũ Động Càn Khôn</span>
        <button
          type="button"
          onClick={() => {
            setActiveTab('arena');
            setRestartSignal((s) => s + 1);
          }}
          className="text-gold font-medium hover:underline cursor-pointer min-h-[36px] flex items-center"
        >
          Vào trận thử mới
        </button>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (< 1024px, thumb-zone ergonomics, <=15% combined sticky height) */}
      <nav
        aria-label="Điều hướng chính"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 pb-safe bg-[#FAF6EC]/95 backdrop-blur-md border-t border-[#CFC3AA] grid grid-cols-7 items-center shadow-[0_-2px_10px_rgba(36,31,24,0.06)]"
      >
        {navTabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'text-gold font-semibold' : 'text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              {t.icon}
              <span className="text-[10px] font-medium leading-none tracking-tight whitespace-nowrap">
                {t.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
    );
  })();

  return (
    <>
      {content}
      <BackgroundMusic />
    </>
  );
}
