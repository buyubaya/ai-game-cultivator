import { PARAM_LABELS, resolveSkillParams, SKILLS } from '../data/skills';
import {
  AutoTuneChange,
  BalanceExportPayload,
  BatchSimulationResult,
  BuildConfig,
  FormulaRules,
  SkillOverrides,
  TunableSkillParams,
} from '../types/game';

export function buildExportPayload(
  baseMode: 'raw' | 'balanced',
  formulaRules: FormulaRules,
  skillOverrides: SkillOverrides,
  playerBuild: BuildConfig,
  bossBuild: BuildConfig,
  lastSimulation: BatchSimulationResult | null,
  autoTuneLog: AutoTuneChange[]
): BalanceExportPayload {
  const resolvedSkills: Record<string, TunableSkillParams> = {};
  for (const s of SKILLS) {
    resolvedSkills[s.id] = resolveSkillParams(s, baseMode, skillOverrides);
  }
  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    baseMode,
    formulaRules,
    skillOverrides,
    resolvedSkills,
    playerBuild,
    bossBuild,
    lastSimulation,
    autoTuneLog,
  };
}

export function generateMarkdownReport(payload: BalanceExportPayload): string {
  const lines: string[] = [];
  lines.push(`# Báo Cáo Cân Bằng — Mộng Đạo Giới`);
  lines.push(``);
  lines.push(`- **Thời điểm xuất:** ${new Date(payload.exportedAt).toLocaleString('vi-VN')}`);
  lines.push(`- **Bộ nền:** ${payload.baseMode === 'raw' ? 'Gốc Wiki (rev. 13707)' : 'Cân bằng v1'}`);
  lines.push(`- **Chế độ công thức:** ${payload.formulaRules.presetName}`);
  lines.push(``);

  lines.push(`## 1. Quy tắc chỉ số & Trần tối đa (Hard Caps)`);
  lines.push(`| Tham số | Giá trị |`);
  lines.push(`| :--- | :---: |`);
  lines.push(`| Trần Né tối đa | \`${payload.formulaRules.maxDodgePct}%\` |`);
  lines.push(`| Trần Chặn tối đa | \`${payload.formulaRules.maxBlockPct}%\` |`);
  lines.push(`| Giảm sát thương khi Chặn | \`${payload.formulaRules.blockReductionPct}%\` |`);
  lines.push(`| Hằng số Giáp K | \`${payload.formulaRules.armorConstantK}\` |`);
  lines.push(`| Trần giảm dmg từ Giáp | \`${payload.formulaRules.maxArmorDrPct}%\` |`);
  lines.push(`| Trần Bạo kích | \`${payload.formulaRules.maxCritPct}%\` |`);
  lines.push(`| Hệ số Bạo kích | \`×${payload.formulaRules.globalCritMult}\` |`);
  lines.push(`| Sát thương sàn | \`${payload.formulaRules.minDamageFloorPct}%\` / \`${payload.formulaRules.minDamageFlat} flat\` |`);
  lines.push(`| Nhịp ra đòn chuẩn (base_time_to_attack) | \`${payload.formulaRules.baseTimeToAttackSec}s\` |`);
  lines.push(`| Anti-Crit theo HP/Speed (Pockie Pirates) | \`${payload.formulaRules.usePirateAntiCrit ? 'Bật' : 'Tắt'}\` |`);
  lines.push(``);

  lines.push(`## 2. Danh sách thông số kỹ năng khác với Gốc Wiki`);
  lines.push(`| Kỹ năng | Thông số | Gốc Wiki | Hiện tại |`);
  lines.push(`| :--- | :--- | :---: | :---: |`);

  let diffCount = 0;
  for (const s of SKILLS) {
    const cur = payload.resolvedSkills[s.id];
    if (!cur) continue;
    (Object.keys(PARAM_LABELS) as (keyof TunableSkillParams)[]).forEach((k) => {
      if (cur[k] !== s.raw[k]) {
        diffCount += 1;
        lines.push(`| ${s.viName} (${s.name}) | ${PARAM_LABELS[k].label} | ${s.raw[k]}${PARAM_LABELS[k].unit} | **${cur[k]}${PARAM_LABELS[k].unit}** |`);
      }
    });
  }
  if (diffCount === 0) {
    lines.push(`| _(Không có thay đổi so với Gốc Wiki)_ | — | — | — |`);
  }
  lines.push(``);

  if (payload.lastSimulation) {
    const sim = payload.lastSimulation;
    lines.push(`## 3. Kết quả mô phỏng gần nhất (${sim.iterations} trận)`);
    lines.push(`- **Nhãn:** ${sim.label}`);
    lines.push(`- **Tỉ lệ thắng / thua / hòa:** ${sim.winRatePct}% (${sim.playerWins}W) / ${((sim.enemyWins / sim.iterations) * 100).toFixed(1)}% (${sim.enemyWins}L) / ${sim.drawRatePct}% (${sim.draws}D)`);
    lines.push(`- **Thời lượng TB:** ${sim.avgDurationSec}s · **DPS Ta/Địch:** ${sim.avgPlayerDps} / ${sim.avgEnemyDps}`);
    lines.push(`- **Anti-Stall:** \`0-dmg ${sim.zeroDmgPct}%\` · \`Né ${sim.dodgePct}%\` · \`Chặn ${sim.blockPct}%\` · \`Chuỗi hụt dài nhất ${sim.maxMissOrZeroStreak}\``);
    lines.push(``);
    lines.push(`| Kỹ năng | Lần nổ TB/trận | Dmg TB | Hồi TB | % Output | Đánh giá |`);
    lines.push(`| :--- | :---: | :---: | :---: | :---: | :---: |`);
    for (const st of sim.skillBreakdown) {
      lines.push(`| ${st.viName} (${st.skillName}) | ${st.avgProcs} | ${st.avgDamage} | ${st.avgHeal} | ${st.outputSharePct}% | ${st.flag === 'overpowered' ? 'Quá mạnh' : st.flag === 'underperforming' ? 'Ít nổ' : 'Ổn'} |`);
    }
    lines.push(``);
  }

  if (payload.autoTuneLog.length > 0) {
    lines.push(`## 4. Nhật ký Auto-Tune (${payload.autoTuneLog.length} chỉnh sửa)`);
    lines.push(`| Vòng | Mục tiêu | Thông số | Cũ → Mới | Thắng trước→sau | Lý do |`);
    lines.push(`| :-: | :--- | :--- | :---: | :---: | :--- |`);
    for (const c of payload.autoTuneLog) {
      lines.push(`| ${c.round} | ${c.targetLabel}${c.reverted ? ' *(đã hoàn tác)*' : ''} | ${c.fieldLabel} | ${c.oldValue} → **${c.newValue}** | ${c.winRateBefore}% → ${c.winRateAfter}% | ${c.reason} |`);
    }
  }

  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedJson(rawText: string): BalanceExportPayload | null {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.formulaRules || !parsed.skillOverrides) return null;
    return parsed as BalanceExportPayload;
  } catch {
    return null;
  }
}
