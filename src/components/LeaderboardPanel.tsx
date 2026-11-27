import React, { useMemo, useState } from 'react';
import { Trophy, RotateCcw } from 'lucide-react';
import { LeaderboardEntry } from '../types/game';

interface LeaderboardPanelProps {
  entries: LeaderboardEntry[];
  currentPlayerId: string;
  onResetCustomScores: () => void;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  entries,
  currentPlayerId,
  onResetCustomScores,
}) => {
  const [classFilter, setClassFilter] = useState<string>('Semua');

  const classes = useMemo(() => {
    const unique = Array.from(new Set(entries.map((e) => e.className)));
    return ['Semua', ...unique];
  }, [entries]);

  const sortedEntries = useMemo(() => {
    const filtered =
      classFilter === 'Semua'
        ? entries
        : entries.filter((e) => e.className === classFilter);
    return [...filtered].sort((a, b) => b.score - a.score);
  }, [entries, classFilter]);

  const currentRank =
    sortedEntries.findIndex((e) => e.id === currentPlayerId) + 1;

  return (
    <section
      aria-label="Papan Pendahulu Kelas"
      className="bg-[#122B44] border border-sky-200/15 rounded-2xl shadow-xl overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-sky-200/12 bg-[#0D2136] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-white">
              Papan Pendahulu
            </h2>
            <p className="text-xs text-sky-300">
              {currentRank > 0
                ? `Kedudukan anda: #${currentRank} daripada ${sortedEntries.length} murid`
                : 'Skor masa sebenar murid Tahun 6'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetCustomScores}
          title="Tetapkan semula rekod pemain"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Set Semula
        </button>
      </div>

      <div className="px-5 pt-3 pb-2 flex items-center gap-1.5 overflow-x-auto">
        {classes.map((cls) => (
          <button
            key={cls}
            type="button"
            onClick={() => setClassFilter(cls)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              classFilter === cls
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-[#0D2136] text-slate-300 hover:text-white border border-sky-200/15'
            }`}
          >
            {cls}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-sky-200/12 text-[11px] font-semibold text-slate-400">
              <th className="py-2.5 pl-5 pr-2 w-12">Ked.</th>
              <th className="py-2.5 px-2">Murid</th>
              <th className="py-2.5 px-2 text-right">Ketepatan</th>
              <th className="py-2.5 pl-2 pr-5 text-right">Skor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-200/10 text-xs">
            {sortedEntries.map((entry, idx) => {
              const isMe = entry.id === currentPlayerId;
              return (
                <tr
                  key={entry.id}
                  className={
                    isMe
                      ? 'bg-emerald-500/20 font-semibold text-white'
                      : 'text-slate-200 hover:bg-white/5'
                  }
                >
                  <td
                    className={`py-2.5 pl-5 pr-2 font-mono-num ${
                      idx === 0
                        ? 'text-amber-300 font-bold'
                        : idx === 1
                        ? 'text-sky-300 font-bold'
                        : idx === 2
                        ? 'text-emerald-300 font-bold'
                        : 'text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="truncate max-w-[160px] text-white">
                      {entry.name}
                      {isMe ? ' (Anda)' : ''}
                    </div>
                    <div className="text-[11px] font-normal text-slate-400">
                      {entry.className} · Kombo {entry.maxStreak}x
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-num text-slate-300">
                    {entry.accuracy}%
                  </td>
                  <td className="py-2.5 pl-2 pr-5 text-right font-mono-num font-bold text-emerald-300">
                    {entry.score.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
