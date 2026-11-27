import { GameQuestion, LeaderboardEntry, ReadingBenefit } from '../types/game';

export const READING_PASSAGE_INTRO =
  'Irfan selalu bercuti dengan keluarganya. Dia telah membaca rencana tentang kebaikan bercuti dengan keluarga.';

export const READING_BENEFITS: ReadingBenefit[] = [
  {
    id: 'hubungan',
    number: '1',
    title: 'Memperkukuh Hubungan Kekeluargaan',
    summary:
      'Percutian membolehkan ahli keluarga melupakan tugas rutin seketika. Mereka boleh bermandi-manda, merentas hutan, dan bermain di taman tema. Kegiatan yang dilakukan dengan ahli keluarga ini dapat mempererat hubungan kekeluargaan.',
    keyPoints: [
      'Melupakan tugas rutin seketika',
      'Bermandi-manda, merentas hutan & bermain di taman tema',
      'Mempererat hubungan sesama ahli keluarga',
    ],
    accentColor: '#059669',
    surfaceTint: '#ECFDF5',
    borderTint: '#A7F3D0',
  },
  {
    id: 'kenangan',
    number: '2',
    title: 'Menjadi Kenangan Indah',
    summary:
      'Percutian merupakan kegiatan yang menjadi kenangan ahli keluarga. Kenangan ini akan tersimpan dalam ingatan. Antara kenangan indah tersebut termasuklah melawat tempat menarik, menikmati keindahan alam, dan merasai keenakan makanan.',
    keyPoints: [
      'Kenangan manis tersimpan lama dalam ingatan',
      'Melawat tempat menarik & menikmati keindahan alam',
      'Merasai keenakan makanan tempatan',
    ],
    accentColor: '#0284C7',
    surfaceTint: '#F0F9FF',
    borderTint: '#BAE6FD',
  },
  {
    id: 'pengalaman',
    number: '3',
    title: 'Mendapat Pengalaman Baharu',
    summary:
      'Semasa bercuti, kita akan mengalami suasana yang berlainan daripada tempat sendiri. Sebagai contoh, keluarga yang biasa tinggal di bandar dapat menikmati suasana desa. Jika ke luar negara pula, ahli keluarga akan mengalami keadaan cuaca yang berbeza.',
    keyPoints: [
      'Mengalami suasana berlainan daripada tempat tinggal sendiri',
      'Keluarga bandar dapat menikmati ketenangan suasana desa',
      'Mengalami keadaan cuaca yang berbeza di luar negara',
    ],
    accentColor: '#D97706',
    surfaceTint: '#FFFBEB',
    borderTint: '#FDE68A',
  },
  {
    id: 'ilmu',
    number: '4',
    title: 'Meningkatkan Ilmu Pengetahuan',
    summary:
      'Banyak pengetahuan diperoleh semasa bercuti. Misalnya, ahli keluarga mengetahui sejarah, kraf tangan, dan keunikan tempat yang dikunjungi oleh mereka. Agar percutian tidak sia-sia, ibu bapa boleh meminta anak-anak menulis catatan tentang ilmu pengetahuan tersebut.',
    keyPoints: [
      'Mengetahui sejarah, kraf tangan & keunikan sesuatu tempat',
      'Menulis catatan ilmu supaya percutian tidak sia-sia',
      'Pembelajaran bermakna di luar bilik darjah',
    ],
    accentColor: '#7C3AED',
    surfaceTint: '#F5F3FF',
    borderTint: '#DDD6FE',
  },
];

const CORE_BENEFIT_BASKETS = [
  {
    id: 'hubungan',
    label: 'A',
    shortTitle: 'Memperkukuh Hubungan Kekeluargaan',
    category: 'hubungan' as const,
  },
  {
    id: 'kenangan',
    label: 'B',
    shortTitle: 'Menjadi Kenangan Indah',
    category: 'kenangan' as const,
  },
  {
    id: 'pengalaman',
    label: 'C',
    shortTitle: 'Mendapat Pengalaman Baharu',
    category: 'pengalaman' as const,
  },
  {
    id: 'ilmu',
    label: 'D',
    shortTitle: 'Meningkatkan Ilmu Pengetahuan',
    category: 'ilmu' as const,
  },
];

export const GAME_QUESTIONS: GameQuestion[] = [
  {
    id: 1,
    tier: 'Kenal Pasti Manfaat',
    skillFocus: 'hubungan',
    clue: 'Petikan Rencana 1',
    prompt:
      'Ahli keluarga melupakan tugas rutin seketika sambil bermandi-manda, merentas hutan, dan bermain di taman tema bersama-sama.',
    options: CORE_BENEFIT_BASKETS,
    correctOptionId: 'hubungan',
    explanation:
      'Aktiviti riadah bersama seperti bermandi-manda dan merentas hutan dapat mempererat dan memperkukuh hubungan kekeluargaan.',
  },
  {
    id: 2,
    tier: 'Kenal Pasti Manfaat',
    skillFocus: 'kenangan',
    clue: 'Petikan Rencana 2',
    prompt:
      'Keluarga Irfan melawat tempat menarik, menikmati keindahan alam semula jadi, dan merasai keenakan makanan yang terus diingati.',
    options: CORE_BENEFIT_BASKETS,
    correctOptionId: 'kenangan',
    explanation:
      'Detik melawat tempat menarik, menikmati alam, dan menjamu selera bersama menjadi kenangan indah yang tersimpan dalam ingatan.',
  },
  {
    id: 3,
    tier: 'Kenal Pasti Manfaat',
    skillFocus: 'pengalaman',
    clue: 'Petikan Rencana 3',
    prompt:
      'Keluarga yang biasa tinggal di bandar besar bercuti ke kampung untuk menikmati suasana desa atau mengalami cuaca berbeza di luar negara.',
    options: CORE_BENEFIT_BASKETS,
    correctOptionId: 'pengalaman',
    explanation:
      'Suasana desa dan cuaca berbeza memberi pendedahan serta pengalaman baharu yang berlainan daripada rutin tempat sendiri.',
  },
  {
    id: 4,
    tier: 'Kenal Pasti Manfaat',
    skillFocus: 'ilmu',
    clue: 'Petikan Rencana 4',
    prompt:
      'Ibu bapa meminta anak-anak menulis catatan tentang sejarah, kraf tangan, dan keunikan tempat yang dikunjungi.',
    options: CORE_BENEFIT_BASKETS,
    correctOptionId: 'ilmu',
    explanation:
      'Mengetahui sejarah serta kraf tangan tempatan dan menulis catatan dapat meningkatkan ilmu pengetahuan anak-anak.',
  },
  {
    id: 5,
    tier: 'Fahami Tersurat',
    skillFocus: 'ilmu',
    clue: 'Soalan Pemahaman Teks',
    prompt:
      'Berdasarkan rencana, apakah langkah yang dicadangkan kepada ibu bapa agar percutian anak-anak tidak sia-sia?',
    options: [
      { id: 'opt1', label: 'A', shortTitle: 'Membeli banyak cenderamata mahal' },
      { id: 'opt2', label: 'B', shortTitle: 'Meminta anak menulis catatan ilmu' },
      { id: 'opt3', label: 'C', shortTitle: 'Menonton televisyen di calet' },
      { id: 'opt4', label: 'D', shortTitle: 'Bercuti hanya di pusat beli-belah' },
    ],
    correctOptionId: 'opt2',
    explanation:
      'Teks menyatakan ibu bapa boleh meminta anak-anak menulis catatan tentang ilmu pengetahuan yang diperoleh agar percutian tidak sia-sia.',
  },
  {
    id: 6,
    tier: 'Fahami Tersurat',
    skillFocus: 'hubungan',
    clue: 'Soalan Pemahaman Teks',
    prompt:
      'Manakah antara aktiviti berikut disebut dalam rencana sebagai cara mempererat hubungan kekeluargaan?',
    options: [
      { id: 'opt1', label: 'A', shortTitle: 'Bermandi-manda dan merentas hutan' },
      { id: 'opt2', label: 'B', shortTitle: 'Menyiapkan kerja pejabat di rumah' },
      { id: 'opt3', label: 'C', shortTitle: 'Bermain permainan video bersendirian' },
      { id: 'opt4', label: 'D', shortTitle: 'Mengulang kaji di perpustakaan' },
    ],
    correctOptionId: 'opt1',
    explanation:
      'Rencana menyebut aktiviti bermandi-manda, merentas hutan, dan bermain di taman tema membantu ahli keluarga melupakan tugas rutin dan erat bersama.',
  },
  {
    id: 7,
    tier: 'Fahami Tersurat',
    skillFocus: 'kenangan',
    clue: 'Soalan Pemahaman Teks',
    prompt:
      'Apakah tiga perkara yang tersimpan dalam ingatan sebagai kenangan indah semasa percutian keluarga?',
    options: [
      { id: 'opt1', label: 'A', shortTitle: 'Tugas rutin, kerja rumah, kesesakan' },
      { id: 'opt2', label: 'B', shortTitle: 'Sejarah, peta jalan, jadual bas' },
      { id: 'opt3', label: 'C', shortTitle: 'Tempat menarik, keindahan alam, makanan' },
      { id: 'opt4', label: 'D', shortTitle: 'Cuaca salji, pakaian tebal, tiket' },
    ],
    correctOptionId: 'opt3',
    explanation:
      'Antara kenangan indah yang dinyatakan dalam teks ialah melawat tempat menarik, menikmati keindahan alam, dan merasai keenakan makanan.',
  },
  {
    id: 8,
    tier: 'Mentafsir KBAT',
    skillFocus: 'pengalaman',
    clue: 'KBAT · Menganalisis & Mentafsir',
    prompt:
      'Encik Nabil membawa keluarganya dari Kuala Lumpur ke Tanah Tinggi Cameron yang bersuhu 20°C dan berkabus. Apakah tafsiran manfaat paling tepat?',
    options: [
      { id: 'opt1', label: 'A', shortTitle: 'Menghindari semua ahli keluarga' },
      { id: 'opt2', label: 'B', shortTitle: 'Mengalami suasana & cuaca berlainan' },
      { id: 'opt3', label: 'C', shortTitle: 'Menggantikan waktu persekolahan' },
      { id: 'opt4', label: 'D', shortTitle: 'Membazirkan masa hujung minggu' },
    ],
    correctOptionId: 'opt2',
    explanation:
      'Keluarga dari bandar besar merasai suhu dingin tanah tinggi dan alam semula jadi berbeza — ini menepati manfaat mendapat pengalaman baharu.',
  },
  {
    id: 9,
    tier: 'Mentafsir KBAT',
    skillFocus: 'ilmu',
    clue: 'KBAT · Menganalisis & Mentafsir',
    prompt:
      'Mengapakah lawatan ke Muzium Negara dan bengkel batik di Kelantan amat digalakkan untuk murid Tahun 6 semasa cuti sekolah?',
    options: [
      { id: 'opt1', label: 'A', shortTitle: 'Supaya murid dapat tidur sepanjang hari' },
      { id: 'opt2', label: 'B', shortTitle: 'Mengelakkan murid berjumpa rakan' },
      { id: 'opt3', label: 'C', shortTitle: 'Menambah ilmu sejarah & seni kraf tangan' },
      { id: 'opt4', label: 'D', shortTitle: 'Hanya untuk bergambar tanpa catatan' },
    ],
    correctOptionId: 'opt3',
    explanation:
      'Muzium dan bengkel kraf tangan memberi pengetahuan langsung tentang sejarah dan keunikan warisan tempatan yang dikunjungi.',
  },
  {
    id: 10,
    tier: 'Mentafsir KBAT',
    skillFocus: 'hubungan',
    clue: 'KBAT · Nilai Murni & Rasional',
    prompt:
      'Pada pendapat kamu, mengapakah kita perlu meluangkan masa bercuti bersama keluarga walaupun ibu bapa sibuk dengan tugas harian?',
    options: [
      { id: 'opt1', label: 'A', shortTitle: 'Rehatkan minda & kukuhkan kasih sayang' },
      { id: 'opt2', label: 'B', shortTitle: 'Menambah beban kerja rutin keluarga' },
      { id: 'opt3', label: 'C', shortTitle: 'Menghabiskan wang simpanan dengan cepat' },
      { id: 'opt4', label: 'D', shortTitle: 'Menjauhkan diri daripada masyarakat' },
    ],
    correctOptionId: 'opt1',
    explanation:
      'Percutian membantu ahli keluarga berehat daripada tugas rutin, berkongsi kegembiraan, dan mengukuhkan kasih sayang kekeluargaan.',
  },
];

export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed-1',
    name: 'Irfan Hakimi',
    className: '6 Bestari',
    score: 1245,
    accuracy: 90,
    maxStreak: 6,
    avgTimeSec: 4.2,
    updatedAt: 'Hari ini',
  },
  {
    id: 'seed-2',
    name: 'Aisyah Humaira',
    className: '6 Cemerlang',
    score: 1120,
    accuracy: 90,
    maxStreak: 5,
    avgTimeSec: 4.8,
    updatedAt: 'Hari ini',
  },
  {
    id: 'seed-3',
    name: 'Danish Haikal',
    className: '6 Bestari',
    score: 965,
    accuracy: 80,
    maxStreak: 4,
    avgTimeSec: 5.4,
    updatedAt: 'Hari ini',
  },
  {
    id: 'seed-4',
    name: 'Nurul Ain',
    className: '6 Cemerlang',
    score: 820,
    accuracy: 70,
    maxStreak: 3,
    avgTimeSec: 6.1,
    updatedAt: 'Hari ini',
  },
  {
    id: 'seed-5',
    name: 'Harith Iskandar',
    className: '6 Bestari',
    score: 640,
    accuracy: 60,
    maxStreak: 2,
    avgTimeSec: 6.9,
    updatedAt: 'Hari ini',
  },
];

export const SKILL_LABELS: Record<string, string> = {
  hubungan: 'Hubungan Kekeluargaan',
  kenangan: 'Kenangan Indah',
  pengalaman: 'Pengalaman Baharu',
  ilmu: 'Ilmu Pengetahuan',
};
