// Tes refleksi diri. Pertanyaan ditulis untuk refleksi, bukan alat ukur klinis,
// jadi hasilnya tidak boleh disebut diagnosis.

export const ANSWERS = ['Tidak Pernah', 'Jarang', 'Kadang-kadang', 'Sering', 'Sangat Sering']

export const TESTS = [
  {
    id: 'stress',
    name: 'Tes Stress',
    icon: 'brain',
    minutes: 3,
    description: 'Kenali seberapa besar tekanan pikiran yang kamu rasakan sehari-hari.',
    questions: [
      'Apakah Anda merasa sulit untuk rileks atau merasa tegang tanpa alasan yang jelas?',
      'Apakah Anda merasa terbebani oleh tugas, pekerjaan, atau tanggung jawab yang sedang dijalani?',
      'Apakah Anda mengalami kesulitan untuk berkonsentrasi karena terlalu banyak pikiran atau kekhawatiran?',
      'Apakah Anda merasa mudah marah, kesal, atau emosional terhadap hal-hal kecil?',
      'Apakah Anda merasa lelah secara fisik maupun mental meskipun tidak melakukan aktivitas yang berat?',
    ],
    steps: [
      ['Tidur cukup 7 sampai 8 jam', 'Beri tubuh dan pikiran waktu pulih.'],
      ['Latihan napas 5 menit', 'Tarik napas perlahan, lalu hembuskan lebih panjang.'],
      ['Jalan santai di ruang terbuka', 'Bergerak ringan membantu meredakan tegang.'],
      ['Pecah tugas jadi bagian kecil', 'Mulai dari satu hal yang paling mudah.'],
    ],
  },
  {
    id: 'depresi',
    name: 'Tes Depresi',
    icon: 'sad',
    minutes: 4,
    description: 'Kenali perubahan suasana hati, minat, dan energimu belakangan ini.',
    questions: [
      'Apakah Anda merasa sedih, murung, atau hampa hampir sepanjang hari?',
      'Apakah Anda kehilangan minat pada hal-hal yang biasanya Anda sukai?',
      'Apakah Anda merasa kehilangan tenaga untuk memulai kegiatan sehari-hari?',
      'Apakah tidur atau nafsu makan Anda berubah dari biasanya?',
      'Apakah Anda merasa kecewa pada diri sendiri atau merasa kurang berharga?',
    ],
    steps: [
      ['Ceritakan pada orang tepercaya', 'Kamu tidak perlu menanggungnya sendirian.'],
      ['Buat jadwal kecil harian', 'Satu kegiatan ringan sudah cukup untuk memulai.'],
      ['Keluar dan kena cahaya pagi', 'Cahaya pagi membantu menata ritme tidur.'],
      ['Bicara dengan konselor', 'Dukungan profesional membantu memahami yang kamu rasakan.'],
    ],
  },
  {
    id: 'burnout',
    name: 'Tes Burnout',
    icon: 'fire',
    minutes: 3,
    premium: true,
    description: 'Kenali tanda kelelahan karena kuliah, kerja, atau organisasi yang menumpuk.',
    questions: [
      'Apakah Anda merasa kehabisan energi setelah kuliah atau bekerja?',
      'Apakah Anda merasa berat untuk memulai tugas atau pekerjaan di pagi hari?',
      'Apakah Anda merasa tidak peduli lagi pada tugas yang dulu terasa penting?',
      'Apakah Anda merasa hasil kerja Anda tidak sebanding dengan usaha yang dikeluarkan?',
      'Apakah Anda sulit melepaskan pikiran dari tugas atau pekerjaan saat beristirahat?',
    ],
    steps: [
      ['Tentukan jam selesai', 'Beri batas jelas antara tugas dan istirahat.'],
      ['Bagi atau tunda tugas', 'Bicarakan beban yang terlalu banyak dengan tim atau dosen.'],
      ['Ambil jeda singkat', 'Berhenti 5 menit setiap selesai satu bagian tugas.'],
      ['Kembali ke hal yang disukai', 'Luangkan waktu untuk kegiatan tanpa target.'],
    ],
  },
  {
    id: 'kesepian',
    name: 'Tes Kesepian',
    icon: 'handshake',
    minutes: 3,
    premium: true,
    description: 'Kenali kualitas hubungan sosial dan rasa terhubung dengan orang lain.',
    questions: [
      'Apakah Anda merasa tidak punya teman untuk bercerita saat membutuhkannya?',
      'Apakah Anda merasa sendirian meskipun sedang berada di antara banyak orang?',
      'Apakah Anda merasa orang di sekitar kurang memahami diri Anda?',
      'Apakah Anda merasa ditinggalkan atau tidak dilibatkan oleh teman atau keluarga?',
      'Apakah Anda menahan diri untuk menghubungi orang lain walau sebenarnya ingin?',
    ],
    steps: [
      ['Kirim pesan ke satu teman', 'Sapaan singkat sudah cukup untuk memulai.'],
      ['Ikut kegiatan bersama', 'Pilih komunitas atau kelas yang sesuai minatmu.'],
      ['Berbagi di Komunitas', 'Baca dan tulis cerita bersama anggota CalmMind.'],
      ['Bicara dengan konselor', 'Bahas pola hubungan yang terasa berat.'],
    ],
  },
]

// Tes 8 pertanyaan dari versi sebelumnya. Riwayatnya tetap bisa dibuka dan diubah.
const OLD_TEST = {
  id: '',
  name: 'Refleksi Diri',
  icon: 'leaf',
  answers: ['Tidak pernah', 'Jarang', 'Sering', 'Hampir selalu'],
  questions: [
    'Saya merasa kesulitan mengelola tekanan atau tuntutan aktivitas sehari-hari.',
    'Saya merasa sulit untuk rileks meskipun sedang memiliki waktu istirahat.',
    'Saya mengalami kesulitan berkonsentrasi ketika mengerjakan sesuatu.',
    'Saya merasa kurang bersemangat untuk melakukan aktivitas yang biasanya saya sukai.',
    'Saya merasa kualitas tidur atau waktu istirahat saya terganggu.',
    'Saya merasa kesulitan mengungkapkan perasaan kepada orang yang saya percaya.',
    'Saya merasa kewalahan ketika menghadapi masalah atau perubahan.',
    'Saya merasa kesulitan menjalankan aktivitas sehari-hari karena kondisi emosional saya.',
  ],
  steps: TESTS[0].steps,
}

export const getTest = (id) => TESTS.find((test) => test.id === id) || OLD_TEST
export const getAnswers = (test) => test.answers || ANSWERS
export const getMaxScore = (test) => test.questions.length * (getAnswers(test).length - 1)

// Batas tiap tingkat, sepertiga dari skor tertinggi.
export function getLevels(test) {
  const max = getMaxScore(test)
  const low = Math.floor(max / 3)
  const mid = Math.floor((max * 2) / 3)
  return [
    { level: 'Ringan', from: 0, to: low },
    { level: 'Sedang', from: low + 1, to: mid },
    { level: 'Tinggi', from: mid + 1, to: max },
  ]
}

const LEVEL_TEXT = {
  Ringan: {
    analysis:
      'Sebagian besar hal yang ditanyakan jarang kamu alami. Tetap luangkan waktu untuk beristirahat dan menjaga keseimbangan kegiatanmu.',
    suggestion: 'Pertahankan kebiasaan baikmu dan tetap beri waktu untuk beristirahat.',
  },
  Sedang: {
    analysis:
      'Beberapa hal yang ditanyakan cukup sering kamu alami. Bila berlangsung terus, hal ini bisa memengaruhi tidur, konsentrasi, dan kegiatan harianmu. Coba perhatikan situasi yang memicunya.',
    suggestion: 'Atur waktu istirahat dan ceritakan perasaanmu pada orang yang kamu percaya.',
  },
  Tinggi: {
    analysis:
      'Banyak hal yang ditanyakan sering kamu alami. Kamu tidak harus menghadapinya sendiri. Berbicara dengan konselor bisa membantumu memahami dan melewatinya.',
    suggestion: 'Pertimbangkan berbicara dengan konselor agar mendapat dukungan yang sesuai.',
  },
}

// Ringkasan satu hasil tes untuk ditampilkan.
export function getAssessmentInfo(record) {
  const test = getTest(record.testType)
  const { level } = getLevels(test).find((item) => record.score <= item.to) || { level: 'Tinggi' }
  return { test, testName: test.name, max: getMaxScore(test), level, ...LEVEL_TEXT[level] }
}
