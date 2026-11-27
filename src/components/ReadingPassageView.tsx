import React, { useState } from 'react';
import { BookOpen, Volume2, ArrowLeft } from 'lucide-react';
import { READING_BENEFITS, READING_PASSAGE_INTRO } from '../data/curriculumData';
import heroFamilyImg from '../assets/images/hero_family_vacation_1795788159769.jpg';

interface ReadingPassageViewProps {
  onBackToGame: () => void;
}

const HERO_FAMILY_IMAGE = heroFamilyImg;

export const ReadingPassageView: React.FC<ReadingPassageViewProps> = ({
  onBackToGame,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ms-MY';
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  };

  return (
    <section
      aria-label="Nota Rencana Manfaat Percutian Keluarga"
      className="bg-[#122B44] border border-sky-200/15 rounded-2xl shadow-xl overflow-hidden"
    >
      {/* Illustrated Editorial Header */}
      <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-[#0D2136]">
        {!imgFailed ? (
          <img
            src={HERO_FAMILY_IMAGE}
            alt="Ilustrasi keluarga Malaysia bercuti bersama"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-emerald-800 to-sky-800" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#122B44] via-[#122B44]/55 to-slate-950/30" />

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-300 mb-1">
              Buku Teks Bahasa Melayu Tahun 6 · Unit 2 (Muka Surat 8) · SP 2.1.1
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              Seronoknya Bercuti: Manfaat Percutian Keluarga
            </h2>
          </div>

          <button
            type="button"
            onClick={onBackToGame}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Kembali ke Arena
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#0D2136] border border-sky-200/15">
          <div className="flex items-start gap-3">
            <BookOpen className="w-5 h-5 text-sky-300 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
              {READING_PASSAGE_INTRO}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              speakText(
                `${READING_PASSAGE_INTRO} ${READING_BENEFITS.map(
                  (b) => `${b.number}. ${b.title}. ${b.summary}`
                ).join(' ')}`
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-sky-950 bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            Dengar Semua Teks
          </button>
        </div>

        {/* 4 Manfaat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {READING_BENEFITS.map((benefit) => (
            <article
              key={benefit.id}
              className="rounded-xl border p-5 flex flex-col justify-between gap-3 text-slate-900 shadow-sm"
              style={{
                backgroundColor: benefit.surfaceTint,
                borderColor: benefit.borderTint,
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {benefit.number}. {benefit.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => speakText(`${benefit.title}. ${benefit.summary}`)}
                    aria-label={`Dengar petikan ${benefit.title}`}
                    className="p-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-800 border border-slate-300 transition-colors shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed mb-3">
                  {benefit.summary}
                </p>
              </div>

              <ul className="space-y-1 text-xs font-medium text-slate-700 border-t border-slate-300/60 pt-3">
                {benefit.keyPoints.map((pt) => (
                  <li key={pt}>· {pt}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="rounded-xl border border-sky-200/15 bg-[#0D2136] p-5">
          <h3 className="text-sm font-bold text-amber-300 mb-2">
            Panduan Soalan Mentafsir Teks (SP 2.1.1 · KBAT)
          </h3>
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-200">
            <li>Di manakah tempat percutian yang menepati manfaat yang dinyatakan? Jelaskan.</li>
            <li>Huraikan sebab percutian dengan keluarga memberikan banyak kebaikan.</li>
            <li>Pada pendapat kamu, apakah manfaat percutian yang paling menarik? Mengapa?</li>
          </ol>
        </div>
      </div>
    </section>
  );
};
