import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bookmark,
  Play,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { BOSS_PRESETS, LEVEL_POINT_BUDGETS } from '../data/skills';
import {
  AutoTuneChange,
  AutoTuneRoundSummary,
  BatchSimulationResult,
  BuildConfig,
  FormulaRules,
  MetaCheckRow,
  ProgressionMatrixRow,
  SkillOverrides,
} from '../types/game';
import {
  LEVEL_TIERS,
  runBatchSimulation,
  runMetaCheck,
  runProgressionMatrix,
} from '../../cores/fine-tunes/autotune';

interface SimulationViewProps {
  playerBuild: BuildConfig;
  bossBuild: BuildConfig;
  baseMode: 'raw' | 'balanced';
  overrides: SkillOverrides;
  rules: FormulaRules;
  lastSim: BatchSimulationResult | null;
  snapshotA: BatchSimulationResult | null;
  onSimResult: (res: BatchSimulationResult) => void;
  onPinSnapshot: (res: BatchSimulationResult) => void;
  onClearSnapshot: () => void;
  onRunAutoTune: (maxRounds: number, battlesPerMatchup: number) => void;
  autoTuneChanges: AutoTuneChange[];
  autoTuneRounds: AutoTuneRoundSummary[];
  autoTuneConverged: boolean | null;
  onRevertChange: (changeId: string) => void;
  onRollbackToRound: (round: number) => void;
  onRollbackAllAutoTune: () => void;
  hasPreAutoTuneSnapshot: boolean;
}

function formatDelta(cur: number, base: number, unit = '', invertGood = false) {
  const diff = Number((cur - base).toFixed(1));
  if (diff === 0) return <span className="text-[#5B5244] font-mono-tab">0{unit}</span>;
  const isGood = invertGood ? diff < 0 : diff > 0;
  return (
    <span className={`font-mono-tab font-semibold ${isGood ? 'text-[#255436]' : 'text-[#8F2424]'}`}>
      {diff > 0 ? '+' : ''}
      {diff}
      {unit}
    </span>
  );
}

export const SimulationView: React.FC<SimulationViewProps> = ({
  playerBuild,
  bossBuild,
  baseMode,
  overrides,
  rules,
  lastSim,
  snapshotA,
  onSimResult,
  onPinSnapshot,
  onClearSnapshot,
  onRunAutoTune,
  autoTuneChanges,
  autoTuneRounds,
  autoTuneConverged,
  onRevertChange,
  onRollbackToRound,
  onRollbackAllAutoTune,
  hasPreAutoTuneSnapshot,
}) => {
  const [iterations, setIterations] = useState<20 | 50 | 100>(50);
  const [metaRows, setMetaRows] = useState<MetaCheckRow[] | null>(null);
  const [matrixBossId, setMatrixBossId] = useState<string>('all');
  const [matrixRows, setMatrixRows] = useState<ProgressionMatrixRow[] | null>(null);
  const [maxRounds, setMaxRounds] = useState<number>(6);
  const [atBattles, setAtBattles] = useState<number>(40);

  const handleBatch = () => {
    const res = runBatchSimulation(
      `${playerBuild.name} (${baseMode === 'raw' ? 'Gốc' : 'Cân bằng'})`,
      playerBuild,
      bossBuild,
      baseMode,
      overrides,
      rules,
      iterations
    );
    onSimResult(res);
  };

  const handleMetaCheck = () => {
    const rows = runMetaCheck(bossBuild, baseMode, overrides, rules, 40);
    setMetaRows(rows);
  };

  const handleRunMatrix = () => {
    const rows = runProgressionMatrix(matrixBossId, baseMode, overrides, rules, 25);
    setMatrixRows(rows);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Action Row: Batch Simulator & Auto-Tune Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Manual Batch Test */}
        <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#241F18]">
                Mô phỏng hàng loạt & So sánh A/B
              </h2>
              <p className="text-xs text-[#5B5244] mt-0.5">
                Chạy đồng bộ cùng lõi 100 ms để loại nhiễu RNG và phát hiện chiêu quá mạnh hoặc kẹt trận.
              </p>
            </div>
            <Activity className="w-4 h-4 text-steel shrink-0 mt-1" />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <div className="flex items-center gap-1 bg-[#ECE5D5] p-0.5 border border-[#CFC3AA] rounded-[3px]">
              {([20, 50, 100] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setIterations(n)}
                  className={`px-2.5 py-1 text-xs font-mono-tab rounded-[2px] cursor-pointer ${
                    iterations === n
                      ? 'bg-[#FAF6EC] text-[#241F18] font-semibold shadow-sm'
                      : 'text-[#5B5244] hover:text-[#241F18]'
                  }`}
                >
                  {n} trận
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleBatch}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-steel text-[#FAF6EC] hover:bg-steel-hover rounded-[3px] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Chạy mô phỏng
            </button>

            <button
              type="button"
              onClick={handleMetaCheck}
              className="px-3 py-1.5 text-xs font-medium bg-[#ECE5D5] hover:bg-[#E3DAC5] text-[#241F18] border border-[#CFC3AA] rounded-[3px] cursor-pointer whitespace-nowrap"
            >
              Quét Meta & Stress Test
            </button>

            {lastSim && (
              <button
                type="button"
                onClick={() => onPinSnapshot(lastSim)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gold border border-gold/45 hover:bg-gold/12 rounded-[3px] cursor-pointer whitespace-nowrap"
              >
                <Bookmark className="w-3 h-3" />
                Ghim mốc A
              </button>
            )}
          </div>
        </section>

        {/* Auto-Tune Multi-Round Center */}
        <section className="bg-[#FAF6EC] border border-gold/55 rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#241F18]">
                Auto-Tune — Tự động cân bằng
              </h2>
              <p className="text-xs text-[#5B5244] mt-0.5">
                Tự quét toàn bộ preset + 2 Stress Test qua nhiều vòng, tự chỉnh thông số lệch và ghi Audit Log đầy đủ để hoàn tác nếu chưa hợp lý.
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-gold shrink-0 mt-1" />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#5B5244]">
              <span>Số vòng</span>
              <input
                type="number"
                inputMode="decimal"
                min={2}
                max={12}
                value={maxRounds}
                onChange={(e) => setMaxRounds(Math.max(2, Math.min(12, parseInt(e.target.value, 10) || 6)))}
                className="w-14 sm:w-12 px-1.5 py-1 font-mono-tab text-base sm:text-xs bg-[#F4EFE2] border border-[#CFC3AA] rounded-[2px] text-[#241F18] focus:border-gold focus:outline-none"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#5B5244]">
              <span>Trận/kèo</span>
              <input
                type="number"
                inputMode="decimal"
                min={20}
                max={100}
                step={10}
                value={atBattles}
                onChange={(e) => setAtBattles(Math.max(20, Math.min(100, parseInt(e.target.value, 10) || 40)))}
                className="w-16 sm:w-14 px-1.5 py-1 font-mono-tab text-base sm:text-xs bg-[#F4EFE2] border border-[#CFC3AA] rounded-[2px] text-[#241F18] focus:border-gold focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={() => onRunAutoTune(maxRounds, atBattles)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Chạy Auto-Tune
            </button>

            {hasPreAutoTuneSnapshot && (
              <button
                type="button"
                onClick={onRollbackAllAutoTune}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#8F2424] border border-[#A83232]/45 hover:bg-[#A83232]/12 rounded-[3px] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                Hoàn tác toàn bộ
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Level Progression (Lv.1 → Lv.60) × Multi-Boss Balance Matrix */}
      <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#241F18]">
              Ma trận Cấp độ × Đa Boss (Lv.1 → Lv.60)
            </h3>
            <p className="text-xs text-[#5B5244] mt-0.5">
              Không chia class/hệ: mọi build xuất phát giống hệt ở Lv.1 (0đ) và dùng chung quỹ điểm stats/đồ ở Lv.20 (100đ), Lv.40 (220đ), Lv.60 (360đ).
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunMatrix}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#2D6340] text-[#FAF6EC] hover:bg-[#255436] rounded-[3px] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Chạy ma trận
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setMatrixBossId('all')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer ${
              matrixBossId === 'all'
                ? 'bg-gold/15 border-gold text-[#241F18] font-semibold'
                : 'bg-[#ECE5D5] border-[#CFC3AA] text-[#5B5244] hover:text-[#241F18]'
            }`}
          >
            Trung bình cả {BOSS_PRESETS.length} Boss
          </button>
          {BOSS_PRESETS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setMatrixBossId(b.id)}
              title={b.description}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer ${
                matrixBossId === b.id
                  ? 'bg-[#A83232]/15 border-[#A83232] text-[#8F2424] font-semibold'
                  : 'bg-[#ECE5D5] border-[#CFC3AA] text-[#5B5244] hover:text-[#241F18]'
              }`}
            >
              {b.name} · <span className="opacity-75">{b.roleLabel}</span>
            </button>
          ))}
        </div>

        {matrixRows && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#CFC3AA] text-[#5B5244]">
                  <th className="py-2 pr-3 font-medium">Hệ Build</th>
                  {LEVEL_TIERS.map((lv) => (
                    <th key={lv} className="py-2 px-2 font-medium text-right font-mono-tab">
                      Lv.{lv} <span className="text-[10px] font-normal opacity-80">({LEVEL_POINT_BUDGETS[lv]}đ)</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixRows.map((row) => (
                  <tr key={row.buildId} className="border-b border-[#CFC3AA]/60">
                    <td className="py-2 pr-3 text-[#241F18] font-medium whitespace-nowrap">
                      {row.buildName}
                      {row.isStressTest && (
                        <span className="text-[10px] text-[#8F2424] ml-1.5 font-semibold">· Stress</span>
                      )}
                    </td>
                    {row.cells.map((cell) => {
                      const color =
                        cell.winRatePct >= 38 && cell.winRatePct <= 65
                          ? 'text-[#255436]'
                          : cell.winRatePct < 20 || cell.winRatePct > 80
                            ? 'text-[#8F2424]'
                            : 'text-gold';
                      return (
                        <td key={cell.level} className="py-2 px-2 text-right font-mono-tab whitespace-nowrap">
                          <div className={`font-bold ${color}`}>{cell.winRatePct}%</div>
                          <div className="text-[10px] text-[#5B5244]">
                            {cell.avgDps} DPS{cell.drawRatePct > 10 ? ` · ${cell.drawRatePct}% D` : ''}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Latest Batch Simulation Metrics + Anti-Stall Readout + A/B Diff */}
      {lastSim && (
        <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#CFC3AA]">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-[#241F18]">{lastSim.label}</h3>
              <span className="text-xs text-[#5B5244] font-mono-tab">
                · {lastSim.iterations} trận · {lastSim.timestamp}
              </span>
              {lastSim.stallWarning && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8F2424]">
                  · <AlertTriangle className="w-3.5 h-3.5" /> Cảnh báo kẹt trận (0-dmg &gt; 40% hoặc Hòa &gt; 10%)
                </span>
              )}
            </div>
            {snapshotA && (
              <div className="flex items-center gap-2 text-xs text-[#5B5244]">
                <span>Đang so với Mốc A: <strong className="text-gold">{snapshotA.label}</strong></span>
                <button
                  type="button"
                  onClick={onClearSnapshot}
                  className="text-[#5B5244] hover:text-[#241F18] underline cursor-pointer"
                >
                  Bỏ ghim
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              {
                label: 'Tỉ lệ thắng',
                value: `${lastSim.winRatePct}%`,
                sub: `${lastSim.playerWins}W / ${lastSim.enemyWins}L / ${lastSim.draws}D`,
                delta: snapshotA ? formatDelta(lastSim.winRatePct, snapshotA.winRatePct, '%') : null,
              },
              {
                label: 'Thời lượng TB',
                value: `${lastSim.avgDurationSec}s`,
                sub: `Hòa 180s: ${lastSim.drawRatePct}%`,
                delta: snapshotA ? formatDelta(lastSim.avgDurationSec, snapshotA.avgDurationSec, 's', true) : null,
              },
              {
                label: 'DPS Ta / Địch',
                value: `${lastSim.avgPlayerDps}`,
                sub: `Địch: ${lastSim.avgEnemyDps}`,
                delta: snapshotA ? formatDelta(lastSim.avgPlayerDps, snapshotA.avgPlayerDps, '') : null,
              },
              {
                label: 'Tỉ lệ 0 dmg',
                value: `${lastSim.zeroDmgPct}%`,
                sub: lastSim.zeroDmgPct > 40 ? 'Quá cao' : 'An toàn',
                delta: snapshotA ? formatDelta(lastSim.zeroDmgPct, snapshotA.zeroDmgPct, '%', true) : null,
                warn: lastSim.zeroDmgPct > 40,
              },
              {
                label: 'Né / Chặn / Chí',
                value: `${lastSim.dodgePct}% / ${lastSim.blockPct}%`,
                sub: `Chí mạng: ${lastSim.critPct}%`,
                delta: null,
              },
              {
                label: 'Chuỗi hụt dài nhất',
                value: `${lastSim.maxMissOrZeroStreak}`,
                sub: 'đòn liên tiếp',
                delta: snapshotA ? formatDelta(lastSim.maxMissOrZeroStreak, snapshotA.maxMissOrZeroStreak, '', true) : null,
              },
            ].map((item) => (
              <div key={item.label} className="bg-[#ECE5D5] border border-[#CFC3AA] rounded-[3px] p-2.5">
                <div className="text-[11px] text-[#5B5244]">{item.label}</div>
                <div
                  className={`font-mono-tab text-lg font-bold mt-0.5 ${
                    item.warn ? 'text-[#8F2424]' : 'text-[#241F18]'
                  }`}
                >
                  {item.value}
                </div>
                <div className="flex items-center justify-between text-[10px] text-[#5B5244] mt-0.5">
                  <span>{item.sub}</span>
                  {item.delta}
                </div>
              </div>
            ))}
          </div>

          {/* Per-skill breakdown table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#CFC3AA] text-[#5B5244]">
                  <th className="py-2 pr-3 font-medium">Kỹ năng (Ô 1→6)</th>
                  <th className="py-2 px-2 font-medium text-right">Lần nổ TB</th>
                  <th className="py-2 px-2 font-medium text-right">Tỉ lệ nổ thực</th>
                  <th className="py-2 px-2 font-medium text-right">Dmg TB</th>
                  <th className="py-2 px-2 font-medium text-right">Hồi TB</th>
                  <th className="py-2 px-2 font-medium text-right">% Output</th>
                  <th className="py-2 pl-2 font-medium">Đánh giá</th>
                </tr>
              </thead>
              <tbody>
                {lastSim.skillBreakdown.map((st) => {
                  const prev = snapshotA?.skillBreakdown.find((x) => x.skillId === st.skillId);
                  return (
                    <tr key={st.skillId} className="border-b border-[#CFC3AA]/60">
                      <td className="py-2 pr-3 text-[#241F18] font-medium">
                        {st.viName}{' '}
                        <span className="text-[#5B5244] font-normal">({st.skillName})</span>
                      </td>
                      <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{st.avgProcs}</td>
                      <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{st.actualProcPct}%</td>
                      <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{st.avgDamage}</td>
                      <td className="py-2 px-2 text-right font-mono-tab text-[#255436]">{st.avgHeal}</td>
                      <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">
                        {st.outputSharePct}%{' '}
                        {prev && <span className="ml-1 text-[10px]">({formatDelta(st.outputSharePct, prev.outputSharePct, '%', true)})</span>}
                      </td>
                      <td className="py-2 pl-2">
                        {st.flag === 'overpowered' ? (
                          <span className="text-[#8F2424] font-semibold">Quá mạnh (&gt;35%)</span>
                        ) : st.flag === 'underperforming' ? (
                          <span className="text-gold font-medium">Ít nổ (&lt;0.4)</span>
                        ) : (
                          <span className="text-[#255436] font-medium">Cân bằng</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Meta Check & Stress Test Matrix */}
      {metaRows && (
        <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4">
          <h3 className="text-sm font-semibold text-[#241F18] mb-2">
            Kết quả quét Meta & 2 Stress Test chống kẹt trận
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#CFC3AA] text-[#5B5244]">
                  <th className="py-2 pr-3 font-medium">Build Preset</th>
                  <th className="py-2 px-2 font-medium text-right">Thắng %</th>
                  <th className="py-2 px-2 font-medium text-right">Hòa 180s</th>
                  <th className="py-2 px-2 font-medium text-right">Thời lượng TB</th>
                  <th className="py-2 px-2 font-medium text-right">DPS Ta</th>
                  <th className="py-2 px-2 font-medium text-right">0-dmg %</th>
                  <th className="py-2 px-2 font-medium text-right">Chuỗi hụt</th>
                  <th className="py-2 pl-2 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {metaRows.map((row) => (
                  <tr key={row.buildId} className="border-b border-[#CFC3AA]/60">
                    <td className="py-2 pr-3 font-medium text-[#241F18]">
                      {row.buildName}
                      {row.isStressTest && (
                        <span className="ml-2 text-[10px] text-gold font-semibold">Stress Test</span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{row.result.winRatePct}%</td>
                    <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{row.result.drawRatePct}%</td>
                    <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{row.result.avgDurationSec}s</td>
                    <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{row.result.avgPlayerDps}</td>
                    <td
                      className={`py-2 px-2 text-right font-mono-tab font-semibold ${
                        row.result.zeroDmgPct > 40 ? 'text-[#8F2424]' : 'text-[#241F18]'
                      }`}
                    >
                      {row.result.zeroDmgPct}%
                    </td>
                    <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">{row.result.maxMissOrZeroStreak}</td>
                    <td className="py-2 pl-2">
                      {row.result.stallWarning ? (
                        <span className="text-[#8F2424] font-semibold">Kẹt trận</span>
                      ) : row.result.winRatePct > 65 ? (
                        <span className="text-gold font-medium">Hơi mạnh</span>
                      ) : row.result.winRatePct < 35 ? (
                        <span className="text-steel font-medium">Hơi yếu</span>
                      ) : (
                        <span className="text-[#255436] font-medium">Ổn</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Auto-Tune Audit Log & Rollback */}
      {(autoTuneRounds.length > 0 || autoTuneChanges.length > 0) && (
        <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] shadow-[0_2px_8px_rgba(36,31,24,0.04)] p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#CFC3AA]">
            <div>
              <h3 className="text-sm font-semibold text-[#241F18]">
                Audit Log Auto-Tune ({autoTuneChanges.length} chỉnh sửa / {autoTuneRounds.length} vòng)
              </h3>
              <p className="text-xs text-[#5B5244]">
                {autoTuneConverged
                  ? 'Đã hội tụ về vùng cân bằng mục tiêu.'
                  : 'Đã chạy hết số vòng giới hạn — bạn có thể hoàn tác từng dòng hoặc chạy thêm vòng.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {autoTuneRounds.map((r) => (
                <button
                  key={r.round}
                  type="button"
                  onClick={() => onRollbackToRound(r.round)}
                  className="px-2 py-1 text-[11px] font-mono-tab bg-[#ECE5D5] hover:bg-[#E3DAC5] border border-[#CFC3AA] rounded-[2px] text-[#241F18] cursor-pointer"
                  title={`Quay về trạng thái sau vòng ${r.round}`}
                >
                  Vòng {r.round}: {r.avgWinRatePct}%
                </button>
              ))}
            </div>
          </div>

          {autoTuneChanges.length === 0 ? (
            <p className="text-xs text-[#255436] font-medium">
              Không phát hiện kỹ năng quá mạnh hay lỗi kẹt trận — cấu hình hiện tại đã ở trạng thái ổn định.
            </p>
          ) : (
            <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#CFC3AA] text-[#5B5244]">
                    <th className="py-2 pr-2 font-medium">Vòng</th>
                    <th className="py-2 px-2 font-medium">Mục tiêu</th>
                    <th className="py-2 px-2 font-medium">Thông số</th>
                    <th className="py-2 px-2 font-medium text-right">Cũ → Mới</th>
                    <th className="py-2 px-2 font-medium text-right">Thắng trước→sau</th>
                    <th className="py-2 px-2 font-medium">Lý do</th>
                    <th className="py-2 pl-2 font-medium text-right">Hoàn tác</th>
                  </tr>
                </thead>
                <tbody>
                  {autoTuneChanges.map((c) => (
                    <tr
                      key={c.id}
                      className={`border-b border-[#CFC3AA]/60 ${c.reverted ? 'opacity-45 line-through' : ''}`}
                    >
                      <td className="py-2 pr-2 font-mono-tab text-[#5B5244]">#{c.round}</td>
                      <td className="py-2 px-2 text-[#241F18] font-medium">{c.targetLabel}</td>
                      <td className="py-2 px-2 text-[#5B5244]">{c.fieldLabel}</td>
                      <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">
                        {c.oldValue} → <strong className="text-gold">{c.newValue}</strong>
                      </td>
                      <td className="py-2 px-2 text-right font-mono-tab text-[#241F18]">
                        {c.winRateBefore}% → {c.winRateAfter}%
                      </td>
                      <td className="py-2 px-2 text-[#5B5244] max-w-[260px]">{c.reason}</td>
                      <td className="py-2 pl-2 text-right">
                        {!c.reverted && (
                          <button
                            type="button"
                            onClick={() => onRevertChange(c.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-[#8F2424] border border-[#A83232]/45 hover:bg-[#A83232]/12 rounded-[2px] cursor-pointer"
                          >
                            <Undo2 className="w-3 h-3" />
                            Hoàn tác
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
