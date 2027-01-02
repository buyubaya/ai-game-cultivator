import React from 'react';
import { FORMULA_PRESETS } from '../data/skills';
import { FormulaRules } from '../types/game';

interface StatsConfigViewProps {
  rules: FormulaRules;
  onUpdateRules: (patch: Partial<FormulaRules>) => void;
  onApplyPreset: (preset: 'balanced' | 'pockieNinja' | 'pockiePirates') => void;
}

export const StatsConfigView: React.FC<StatsConfigViewProps> = ({
  rules,
  onUpdateRules,
  onApplyPreset,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Left 2 cols: Global Formula & Hard Caps */}
      <section className="lg:col-span-2 bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 flex flex-col gap-4 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#CFC3AA]">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#241F18]">
              Công thức chỉ số & Trần tối đa (Hard Caps)
            </h2>
            <p className="text-xs text-[#5B5244] mt-0.5">
              Tinh chỉnh tự do các hằng số chống kẹt trận và chuyển đổi nhanh giữa 3 cấu hình tham khảo.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'balanced', label: 'Cân bằng đề xuất' },
                { id: 'pockieNinja', label: 'Pockie Ninja' },
                { id: 'pockiePirates', label: 'Pockie Pirates' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onApplyPreset(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer whitespace-nowrap ${
                  rules.presetName === p.id
                    ? 'bg-gold border-gold text-[#FAF6EC]'
                    : 'bg-[#F4EFE2] border-[#CFC3AA] text-[#5B5244] hover:text-[#241F18]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          {[
            { key: 'maxDodgePct', label: 'Trần Né tối đa (Max Dodge)', unit: '%', min: 15, max: 65, step: 1, hint: 'Khuyến nghị 35%–40% để tránh đánh mãi không trúng.' },
            { key: 'maxBlockPct', label: 'Trần Chặn tối đa (Max Block)', unit: '%', min: 15, max: 70, step: 1, hint: 'Giới hạn cơ hội giảm sát thương khi Chặn.' },
            { key: 'blockReductionPct', label: 'Giảm sát thương khi Chặn', unit: '%', min: 15, max: 60, step: 1, hint: 'Ninja: 40% · Pirates: 50% · Đề xuất: 35%.' },
            { key: 'armorConstantK', label: 'Hằng số Giáp K', unit: '', min: 150, max: 1000, step: 10, hint: 'DR = ArmorThực / (ArmorThực + K).' },
            { key: 'maxArmorDrPct', label: 'Trần giảm dmg từ Giáp', unit: '%', min: 30, max: 85, step: 1, hint: 'Ngăn giáp dày triệt tiêu 100% sát thương.' },
            { key: 'maxCritPct', label: 'Trần Bạo kích (Max Crit)', unit: '%', min: 20, max: 85, step: 1, hint: 'Kiểm soát độ bùng nổ RNG cuối trận.' },
            { key: 'globalCritMult', label: 'Hệ số Bạo kích (Crit Dmg)', unit: '×', min: 1.25, max: 2.5, step: 0.05, hint: 'Ninja: ×2.0 · Pirates: ×1.5 · Đề xuất: ×1.75.' },
            { key: 'minDamageFloorPct', label: 'Sát thương sàn (% Atk gốc)', unit: '%', min: 0, max: 25, step: 1, hint: 'Đòn trúng không Né/Bất tử luôn gây tối thiểu mức này.' },
            { key: 'minDamageFlat', label: 'Sát thương sàn tối thiểu', unit: 'dmg', min: 0, max: 60, step: 1, hint: 'Mức nền cố định chống 0 dmg.' },
            { key: 'pointsPerPercent', label: 'Quy đổi điểm (N điểm = 1%)', unit: 'đ', min: 8, max: 32, step: 1, hint: 'Tham khảo Retro Pockie Ninja: 16 điểm = 1%.' },
            { key: 'maxBattleSec', label: 'Giới hạn trận (max_battle_time)', unit: 's', min: 45, max: 300, step: 5, hint: 'Mặc định 180s (có thể chỉnh về 60–90s). Quá mốc mà chưa bên nào gục → xử Hòa.' },
            { key: 'baseTimeToAttackSec', label: 'Nhịp ra đòn chuẩn (base_time_to_attack)', unit: 's', min: 0.4, max: 1.5, step: 0.05, hint: 'Bên nhanh hơn luôn đánh mỗi X giây thực; bên chậm tỉ lệ theo speed_chậm / speed_nhanh. Giữ nguyên giây logic.' },
          ].map(({ key, label, unit, min, max, step, hint }) => {
            const val = rules[key as keyof FormulaRules] as number;
            return (
              <div key={key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#241F18] font-medium">{label}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {key === 'maxBattleSec' && (
                      <div className="flex items-center gap-1">
                        {[60, 75, 90, 180].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() =>
                              onUpdateRules({
                                maxBattleSec: sec,
                                presetName: 'custom',
                              })
                            }
                            className={`px-1.5 py-0.5 text-[10px] font-mono-tab rounded-[2px] border cursor-pointer ${
                              val === sec
                                ? 'bg-gold border-gold text-[#FAF6EC]'
                                : 'bg-[#F4EFE2] border-[#CFC3AA] text-[#5B5244] hover:text-[#241F18]'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    )}
                    <span className="font-mono-tab text-gold font-semibold">
                      {unit === '×' ? `×${val.toFixed(2)}` : `${val}${unit}`}
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  className="ink-slider w-full"
                  min={min}
                  max={max}
                  step={step}
                  value={val}
                  onChange={(e) =>
                    onUpdateRules({
                      [key]: parseFloat(e.target.value),
                      presetName: 'custom',
                    })
                  }
                />
                <span className="text-[11px] text-[#5B5244]">{hint}</span>
              </div>
            );
          })}
        </div>

        {/* Toggle Switches */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#CFC3AA]">
          {[
            {
              key: 'usePointMode',
              label: 'Chế độ nhập chỉ số phụ theo Điểm (Nđ = 1%)',
              desc: 'Tắt để nhập thẳng % (khuyên dùng khi cân bằng nhanh).',
            },
            {
              key: 'usePirateAntiCrit',
              label: 'Công thức Anti-Crit từ HP & Speed',
              desc: 'Cộng thêm HP × 75% / 1000 + Speed × 25% / 1000 (Pockie Pirates).',
            },
            {
              key: 'applyPassiveMasteryBonus',
              label: 'Bật hệ số +5% cho 10 Tinh thông hệ',
              desc: 'Tăng nhẹ hiệu quả cho kỹ năng trùng hệ với Tinh thông đã chọn.',
            },
            {
              key: 'allowLockedSkills',
              label: 'Mở khóa kỹ năng cấm để test (Tạo Hóa Hồi Sinh)',
              desc: 'Cho phép trang bị Creation Rebirth nhằm đo độ phá cân bằng.',
            },
          ].map((sw) => {
            const checked = Boolean(rules[sw.key as keyof FormulaRules]);
            return (
              <label
                key={sw.key}
                className="flex items-start gap-2.5 p-2.5 bg-[#F4EFE2] border border-[#CFC3AA] rounded-[3px] cursor-pointer hover:border-gold/60"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onUpdateRules({ [sw.key]: e.target.checked })}
                  className="mt-0.5 accent-gold"
                />
                <div className="text-xs">
                  <div className="font-medium text-[#241F18]">{sw.label}</div>
                  <div className="text-[11px] text-[#5B5244] mt-0.5">{sw.desc}</div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Right Col: Self-Contained Reference Summary */}
      <aside className="flex flex-col gap-4">
        <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
          <h3 className="text-sm font-semibold text-[#241F18] mb-2">
            Đối chiếu 2 Wiki (Tự đủ)
          </h3>
          <div className="flex flex-col gap-3 text-xs text-[#5B5244] leading-relaxed">
            <div>
              <div className="text-[#241F18] font-semibold">Retro Pockie Ninja</div>
              <p>
                Chỉ số phụ quy đổi <span className="font-mono-tab text-[#241F18] font-medium">16 điểm = 1%</span> (160đ = 10%, 1600đ = 100%). Đối kháng trực tiếp: Chính xác − Né, Xuyên chặn − Chặn (<span className="font-mono-tab">-40%</span>), Chí mạng (<span className="font-mono-tab">×2.0</span>) − Kháng chí.
              </p>
            </div>
            <div className="pt-2 border-t border-[#CFC3AA]">
              <div className="text-[#241F18] font-semibold">Pockie Pirates</div>
              <p>
                Chặn giảm <span className="font-mono-tab">-50%</span>, Chí mạng <span className="font-mono-tab">+50% (×1.5)</span>. Anti-Crit: <span className="font-mono-tab">HP×75%/1000 + Speed×25%/1000</span> (Constitution tăng Anti-Crit gấp 3× Agility).
              </p>
            </div>
            <div className="pt-2 border-t border-[#CFC3AA]">
              <div className="text-[#241F18] font-semibold">Thứ tự tính sát thương</div>
              <p className="font-mono-tab text-[11px] text-[#3A3227] mt-1">
                Né/Hit → Bất tử/Vụ Ẩn → Chặn/Pierce → Giáp/Phá giáp/K → Crit/Anti-Crit → Khiên/Izanagi/Phong ấn → Sàn dmg 8% → Hút máu/Phản đòn
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#FAF6EC] border border-[#CFC3AA] rounded-[4px] p-4 shadow-[0_2px_8px_rgba(36,31,24,0.04)]">
          <h3 className="text-sm font-semibold text-[#241F18] mb-1.5">
            Ghi chú Linh thú (Pet Skills)
          </h3>
          <p className="text-xs text-[#5B5244] leading-relaxed">
            Hoãn triển khai trong bản cân bằng này. Theo dữ liệu tham khảo, thú nuôi học kỹ năng ngẫu nhiên khi cho ăn trong chuồng (hoặc mua bằng gold/coupon) và bị giới hạn đúng theo hệ thú nuôi.
          </p>
          <div className="mt-3 pt-2 border-t border-[#CFC3AA] text-[11px] text-[#5B5244] font-mono-tab">
            So sánh nhanh: Ninja ({FORMULA_PRESETS.pockieNinja.blockReductionPct}%/×{FORMULA_PRESETS.pockieNinja.globalCritMult}) · Pirates ({FORMULA_PRESETS.pockiePirates.blockReductionPct}%/×{FORMULA_PRESETS.pockiePirates.globalCritMult})
          </div>
        </div>
      </aside>
    </div>
  );
};
