import React, { useMemo, useState } from 'react';
import { SKILL_LABELS } from '../data/curriculumData';
import { SkillCategory, ThrowRecord } from '../types/game';

interface InteractiveChartsProps {
  records: ThrowRecord[];
  totalQuestions: number;
}

type ChartMode = 'trajectory' | 'mastery';

export const InteractiveCharts: React.FC<InteractiveChartsProps> = ({
  records,
  totalQuestions,
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>('trajectory');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxScoreBound = useMemo(() => {
    const highest = records.reduce((acc, r) => Math.max(acc, r.cumulativeScore), 400);
    return Math.ceil(highest / 200) * 200;
  }, [records]);

  const chartGeom = useMemo(() => {
    const W = 560;
    const H = 220;
    const padL = 46;
    const padR = 18;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const points = records.map((rec, i) => {
      const x =
        records.length <= 1
          ? padL + plotW * 0.1
          : padL + (i / Math.max(totalQuestions - 1, records.length - 1)) * plotW;
      const y = padT + plotH - (rec.cumulativeScore / maxScoreBound) * plotH;
      return { x, y, rec };
    });

    return { W, H, padL, padR, padT, padB, plotW, plotH, points };
  }, [records, totalQuestions, maxScoreBound]);

  const masteryStats = useMemo(() => {
    const categories: SkillCategory[] = ['hubungan', 'kenangan', 'pengalaman', 'ilmu'];
    return categories.map((cat) => {
      const items = records.filter((r) => r.skillFocus === cat);
      const correct = items.filter((r) => r.isCorrect).length;
      const pct = items.length > 0 ? Math.round((correct / items.length) * 100) : 0;
      const avgTime =
        items.length > 0
          ? (items.reduce((s, r) => s + r.responseTimeSec, 0) / items.length).toFixed(1)
          : '—';
      return {
        category: cat,
        label: SKILL_LABELS[cat],
        attempted: items.length,
        correct,
        pct,
        avgTime,
      };
    });
  }, [records]);

  const hoveredRecord = hoveredIdx !== null ? records[hoveredIdx] : null;

  return (
    <section
      aria-label="Grafik Interaktif Prestasi Masa Sebenar"
      className="bg-[#122B44] border border-sky-200/15 rounded-2xl shadow-xl overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-sky-200/12 bg-[#0D2136] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">
            Grafik Prestasi Masa Sebenar
          </h2>
          <p className="text-xs text-sky-300">
            Analisis skor setiap balingan &amp; penguasaan kemahiran SP 2.1.1
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#081726] border border-sky-200/15 rounded-lg">
          <button
            type="button"
            onClick={() => setChartMode('trajectory')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'trajectory'
                ? 'bg-emerald-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Skor Masa Sebenar
          </button>
          <button
            type="button"
            onClick={() => setChartMode('mastery')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'mastery'
                ? 'bg-emerald-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Penguasaan Manfaat
          </button>
        </div>
      </div>

      <div className="p-5">
        {chartMode === 'trajectory' ? (
          <div>
            {records.length === 0 ? (
              <div className="h-[220px] flex flex-col items-center justify-center text-center bg-[#0D2136] rounded-xl border border-dashed border-sky-200/20 p-4">
                <p className="text-sm font-semibold text-white mb-1">
                  Belum Ada Data Balingan
                </p>
                <p className="text-xs text-slate-300 max-w-sm">
                  Grafik lengkung skor akan dilukis secara masa sebenar sebaik sahaja anda membuat balingan pertama ke dalam bakul jawapan.
                </p>
              </div>
            ) : (
              <div className="relative">
                <svg
                  viewBox={`0 0 ${chartGeom.W} ${chartGeom.H}`}
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label="Graf skor terkumpul mengikut soalan"
                >
                  <defs>
                    <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34D399" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#34D399" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = chartGeom.padT + chartGeom.plotH * (1 - ratio);
                    const val = Math.round(maxScoreBound * ratio);
                    return (
                      <g key={ratio}>
                        <line
                          x1={chartGeom.padL}
                          y1={y}
                          x2={chartGeom.W - chartGeom.padR}
                          y2={y}
                          stroke="rgba(186, 230, 253, 0.14)"
                          strokeWidth="1"
                        />
                        <text
                          x={chartGeom.padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono-num"
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  {Array.from({ length: totalQuestions }, (_, idx) => {
                    const x =
                      chartGeom.padL +
                      (idx / Math.max(1, totalQuestions - 1)) * chartGeom.plotW;
                    return (
                      <text
                        key={idx}
                        x={x}
                        y={chartGeom.H - 8}
                        textAnchor="middle"
                        className="fill-slate-400 text-[10px] font-mono-num"
                      >
                        S{idx + 1}
                      </text>
                    );
                  })}

                  {chartGeom.points.length > 0 && (
                    <path
                      d={`M ${chartGeom.padL} ${chartGeom.padT + chartGeom.plotH} ${chartGeom.points
                        .map((p) => `L ${p.x} ${p.y}`)
                        .join(' ')} L ${
                        chartGeom.points[chartGeom.points.length - 1].x
                      } ${chartGeom.padT + chartGeom.plotH} Z`}
                      fill="url(#scoreAreaGrad)"
                    />
                  )}

                  {chartGeom.points.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#34D399"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={chartGeom.points.map((p) => `${p.x},${p.y}`).join(' ')}
                    />
                  )}

                  {chartGeom.points.map((p, idx) => {
                    const isHovered = hoveredIdx === idx;
                    return (
                      <g
                        key={p.rec.questionId}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onClick={() => setHoveredIdx(isHovered ? null : idx)}
                      >
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isHovered ? 7.5 : 5.2}
                          fill={p.rec.isCorrect ? '#34D399' : '#FB7185'}
                          stroke="#0D2136"
                          strokeWidth="2.2"
                        />
                        <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-2 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0D2136] border border-sky-200/15 text-xs flex flex-wrap items-center justify-between gap-2">
                  {hoveredRecord ? (
                    <>
                      <span className="font-semibold text-white">
                        Soalan {hoveredRecord.questionId} ·{' '}
                        {hoveredRecord.isCorrect ? 'Tepat' : 'Kurang Tepat'} (Bakul{' '}
                        {hoveredRecord.chosenOptionLabel})
                      </span>
                      <span className="font-mono-num text-emerald-300">
                        +{hoveredRecord.totalEarned} mata · Masa {hoveredRecord.responseTimeSec}s · Jumlah {hoveredRecord.cumulativeScore}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-300">
                      Halakan tetikus atau klik mana-mana titik graf untuk melihat perincian markah setiap balingan.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {masteryStats.map((stat) => (
              <div key={stat.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{stat.label}</span>
                  <span className="font-mono-num text-sky-200">
                    {stat.attempted > 0
                      ? `${stat.correct}/${stat.attempted} tepat (${stat.pct}%) · ${stat.avgTime}s`
                      : 'Belum diuji'}
                  </span>
                </div>
                <div className="w-full h-3 bg-[#081726] rounded-full overflow-hidden border border-sky-200/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${stat.attempted > 0 ? Math.max(6, stat.pct) : 0}%`,
                      backgroundColor:
                        stat.pct >= 75 ? '#34D399' : stat.pct >= 40 ? '#FBBF24' : '#FB7185',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
