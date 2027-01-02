import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';
import { PARAM_LABELS, SKILLS } from '../data/skills';
import {
  AutoTuneChange,
  BalanceExportPayload,
  BatchSimulationResult,
  BuildConfig,
  FormulaRules,
  SkillOverrides,
  TunableSkillParams,
} from '../types/game';
import {
  buildExportPayload,
  downloadTextFile,
  generateMarkdownReport,
  parseImportedJson,
} from '../engine/export';

interface ExportViewProps {
  baseMode: 'raw' | 'balanced';
  formulaRules: FormulaRules;
  skillOverrides: SkillOverrides;
  playerBuild: BuildConfig;
  bossBuild: BuildConfig;
  lastSimulation: BatchSimulationResult | null;
  autoTuneLog: AutoTuneChange[];
  onImportPayload: (payload: BalanceExportPayload) => void;
}

export const ExportView: React.FC<ExportViewProps> = ({
  baseMode,
  formulaRules,
  skillOverrides,
  playerBuild,
  bossBuild,
  lastSimulation,
  autoTuneLog,
  onImportPayload,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [copiedType, setCopiedType] = useState<'json' | 'md' | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const payload = useMemo(
    () =>
      buildExportPayload(
        baseMode,
        formulaRules,
        skillOverrides,
        playerBuild,
        bossBuild,
        lastSimulation,
        autoTuneLog
      ),
    [baseMode, formulaRules, skillOverrides, playerBuild, bossBuild, lastSimulation, autoTuneLog]
  );

  const jsonText = useMemo(() => JSON.stringify(payload, null, 2), [payload]);
  const mdText = useMemo(() => generateMarkdownReport(payload), [payload]);

  const diffs = useMemo(() => {
    const out: {
      skillName: string;
      viName: string;
      fieldLabel: string;
      rawVal: number;
      curVal: number;
      unit: string;
    }[] = [];
    for (const s of SKILLS) {
      const cur = payload.resolvedSkills[s.id];
      if (!cur) continue;
      (Object.keys(PARAM_LABELS) as (keyof TunableSkillParams)[]).forEach((k) => {
        if (cur[k] !== s.raw[k]) {
          out.push({
            skillName: s.name,
            viName: s.viName,
            fieldLabel: PARAM_LABELS[k].label,
            rawVal: s.raw[k],
            curVal: cur[k],
            unit: PARAM_LABELS[k].unit,
          });
        }
      });
    }
    return out;
  }, [payload]);

  const handleCopy = async (type: 'json' | 'md') => {
    const content = type === 'json' ? jsonText : mdText;
    await navigator.clipboard.writeText(content);
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 1600);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedJson(String(reader.result || ''));
      if (!parsed) {
        setImportStatus('File JSON không hợp lệ hoặc thiếu dữ liệu formulaRules / skillOverrides.');
      } else {
        onImportPayload(parsed);
        setImportStatus(`Đã nhập thành công bản cân bằng (${new Date(parsed.exportedAt).toLocaleString('vi-VN')}).`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Export / Import Controls */}
      <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#241F18]">
            Xuất & Nhập file cân bằng
          </h2>
          <p className="text-xs text-[#5B5244] mt-0.5">
            Lưu trữ trọn bộ thông số kỹ năng, trần tối đa, kết quả mô phỏng và Audit Log Auto-Tune để review hoặc nạp lại bất kỳ lúc nào.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadTextFile('skill-balance.json', jsonText, 'application/json')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-gold text-[#FAF6EC] hover:bg-gold-hover rounded-[3px] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Tải JSON
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile('skill-balance-report.md', mdText, 'text/markdown')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#ECE5D5] hover:bg-[#E3DAC5] text-[#241F18] border border-[#CFC3AA] rounded-[3px] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Tải Markdown
          </button>
          <button
            type="button"
            onClick={() => handleCopy('md')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#ECE5D5] hover:bg-[#E3DAC5] text-[#241F18] border border-[#CFC3AA] rounded-[3px] cursor-pointer whitespace-nowrap"
          >
            {copiedType === 'md' ? <Check className="w-3.5 h-3.5 text-[#2D6340]" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedType === 'md' ? 'Đã chép MD' : 'Chép MD'}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-steel border border-steel/45 hover:bg-steel/10 rounded-[3px] cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Nhập JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </section>

      {importStatus && (
        <div className="px-3 py-2 text-xs bg-[#ECE5D5] border border-gold/50 rounded-[3px] text-[#241F18]">
          {importStatus}
        </div>
      )}

      {/* Diff Table vs Raw Wiki */}
      <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-[#241F18]">
            Tổng hợp thay đổi so với Gốc Wiki ({diffs.length} thông số)
          </h3>
          <span className="text-xs text-[#5B5244]">
            Bộ nền hiện tại: {baseMode === 'raw' ? 'Gốc Wiki' : 'Cân bằng v1'}
          </span>
        </div>
        <div className="overflow-x-auto max-h-[280px] overflow-y-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#CFC3AA] text-[#5B5244]">
                <th className="py-2 pr-3 font-medium">Kỹ năng</th>
                <th className="py-2 px-2 font-medium">Thông số</th>
                <th className="py-2 px-2 font-medium text-right">Gốc Wiki</th>
                <th className="py-2 pl-2 font-medium text-right">Hiện tại</th>
              </tr>
            </thead>
            <tbody>
              {diffs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-[#5B5244]">
                    Tất cả thông số đang trùng khớp hoàn toàn với Gốc Wiki.
                  </td>
                </tr>
              ) : (
                diffs.map((d, idx) => (
                  <tr key={`${d.skillName}-${d.fieldLabel}-${idx}`} className="border-b border-[#CFC3AA]/60">
                    <td className="py-1.5 pr-3 text-[#241F18] font-medium">
                      {d.viName} <span className="text-[#5B5244] font-normal">({d.skillName})</span>
                    </td>
                    <td className="py-1.5 px-2 text-[#5B5244]">{d.fieldLabel}</td>
                    <td className="py-1.5 px-2 text-right font-mono-tab text-[#5B5244]">
                      {d.rawVal}
                      {d.unit}
                    </td>
                    <td className="py-1.5 pl-2 text-right font-mono-tab font-semibold text-gold">
                      {d.curVal}
                      {d.unit}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Markdown Preview */}
      <section className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
        <h3 className="text-sm font-semibold text-[#241F18] mb-2">
          Xem trước báo cáo Markdown (skill-balance-report.md)
        </h3>
        <pre className="h-[260px] overflow-auto p-3 bg-[#F4EFE2] border border-[#CFC3AA] rounded-[3px] text-[11px] font-mono text-[#241F18] leading-relaxed whitespace-pre-wrap">
          {mdText}
        </pre>
      </section>
    </div>
  );
};
