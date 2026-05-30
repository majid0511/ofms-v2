// ============================================================
// app.js — Konfigurasi Terpusat OFMS
// Edit file ini untuk mengganti semua teks, nama, warna, dll
// ============================================================

const APP_CONFIG = {

  // ──────────────────────────────────────────
  // IDENTITAS APLIKASI
  // ──────────────────────────────────────────
  app: {
    name:        'OFMS',
    fullName:    'Organization Finance Management System',
    version:     'v2',
    tagline:     'Kelola Keuangan Multi Organisasi',
    description: 'Satu platform untuk semua organisasi Anda. Transaksi, hutang, piutang, laporan, dan notifikasi WA otomatis.',
    logoEmoji:   '💰',
    logoUrl:     null,   // Ganti dengan URL gambar logo jika ada, contoh: '/logo.png'
    faviconEmoji:'₹',
  },

  // ──────────────────────────────────────────
  // WARNA TEMA
  // ──────────────────────────────────────────
  colors: {
    primary:      '#1e3a5f',
    primaryDark:  '#132740',
    primaryLight: '#2563eb',
    accent:       '#3b82f6',
    sidebarFrom:  '#0f1e3d',
    sidebarTo:    '#0a1628',
    success:      '#10b981',
    danger:       '#ef4444',
    warning:      '#f59e0b',
    info:         '#3b82f6',
    roles: {
      owner:       { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      admin:       { bg: 'bg-blue-100',   text: 'text-blue-800'   },
      treasurer:   { bg: 'bg-emerald-100',text: 'text-emerald-800'},
      member:      { bg: 'bg-gray-100',   text: 'text-gray-600'   },
      viewer:      { bg: 'bg-slate-100',  text: 'text-slate-500'  },
      super_admin: { bg: 'bg-purple-100', text: 'text-purple-800' },
    },
  },

  // ──────────────────────────────────────────
  // LABEL ROLE
  // ──────────────────────────────────────────
  roles: {
    owner:       'Pemilik',
    admin:       'Admin',
    treasurer:   'Bendahara',
    member:      'Anggota',
    viewer:      'Penonton',
    super_admin: 'Super Admin',
  },

  // Hak akses per role (ditampilkan di profil & members)
  rolePermissions: {
    owner:     ['Semua akses + hapus organisasi'],
    admin:     ['Kelola anggota & pengaturan', 'Broadcast WA', 'Lihat audit log'],
    treasurer: ['Input transaksi, hutang, piutang', 'Kelola kategori', 'Lihat laporan'],
    member:    ['Lihat semua data keuangan'],
    viewer:    ['Lihat dashboard saja'],
  },

  // ──────────────────────────────────────────
  // LABEL MENU SIDEBAR
  // ──────────────────────────────────────────
  menu: {
    // Grup Keuangan
    dashboard:    'Dashboard',
    transactions: 'Transaksi',
    debts:        'Hutang',
    receivables:  'Piutang',
    reports:      'Laporan',
    invoices:     'Invoice',
    // Grup Manajemen
    broadcast:    'Broadcast WA',
    categories:   'Kategori',
    members:      'Anggota',
    auditLog:     'Audit Log',
    orgSettings:  'Pengaturan Org',
    waSettings:   'Notif WhatsApp',
    // Grup Platform
    organizations:'Semua Organisasi',
    // Bottom
    profile:      'Profil Saya',
    logout:       'Keluar',
  },

  // Label judul grup menu
  menuGroups: {
    finance:    'Keuangan',
    management: 'Manajemen',
    platform:   'Platform',
  },

  // ──────────────────────────────────────────
  // LABEL KEUANGAN
  // ──────────────────────────────────────────
  finance: {
    income:         'Pemasukan',
    expense:        'Pengeluaran',
    balance:        'Saldo',
    totalIncome:    'Total Pemasukan',
    totalExpense:   'Total Pengeluaran',
    currentBalance: 'Saldo Saat Ini',
    debt:           'Hutang',
    receivable:     'Piutang',
    remainingDebt:  'Sisa Hutang',
    remainingRecv:  'Sisa Piutang',
    paid:           'Lunas',
    unpaid:         'Belum Bayar',
    installment:    'Cicilan',
    creditor:       'Kreditur',
    debtor:         'Debitur',
    dueDate:        'Jatuh Tempo',
    paymentDate:    'Tanggal Bayar',
    referenceNo:    'No. Referensi',
    category:       'Kategori',
    description:    'Keterangan',
    amount:         'Jumlah',
    currency:       'IDR',
    currencySymbol: 'Rp',
  },

  // ──────────────────────────────────────────
  // LABEL STATUS
  // ──────────────────────────────────────────
  status: {
    draft:       'Draft',
    sent:        'Terkirim',
    paid:        'Lunas',
    cancelled:   'Batal',
    unpaid:      'Belum Bayar',
    installment: 'Cicilan',
    sending:     'Mengirim...',
    done:        'Selesai',
    failed:      'Gagal',
    active:      'Aktif',
    inactive:    'Nonaktif',
  },

  // ──────────────────────────────────────────
  // LABEL TOMBOL
  // ──────────────────────────────────────────
  buttons: {
    save:       'Simpan',
    cancel:     'Batal',
    delete:     'Hapus',
    edit:       'Edit',
    add:        'Tambah',
    create:     'Buat',
    update:     'Perbarui',
    send:       'Kirim',
    download:   'Unduh',
    export:     'Export',
    search:     'Cari',
    refresh:    'Perbarui',
    back:       'Kembali',
    confirm:    'Konfirmasi',
    loading:    'Memuat...',
    saving:     'Menyimpan...',
    sending:    'Mengirim...',
    login:      'Masuk',
    logout:     'Keluar',
    register:   'Daftar',
    seeAll:     'Lihat semua',
    detail:     'Detail',
    pay:        'Bayar',
    test:       'Kirim Tes',
  },

  // ──────────────────────────────────────────
  // TEKS HALAMAN AUTH
  // ──────────────────────────────────────────
  auth: {
    loginTitle:       'Selamat datang!',
    loginSubtitle:    'Masuk ke akun Anda',
    registerTitle:    'Buat Akun',
    registerSubtitle: 'Daftar dan mulai kelola keuangan organisasi Anda',
    emailLabel:       'Email',
    passwordLabel:    'Password',
    nameLabel:        'Nama Lengkap',
    confirmPassLabel: 'Konfirmasi Password',
    noAccountText:    'Belum punya akun?',
    hasAccountText:   'Sudah punya akun?',
    registerLink:     'Daftar sekarang',
    loginLink:        'Masuk',
    features: [
      '5 Level Role',
      'Multi Organisasi',
      'Notif WhatsApp',
      'Export PDF & Excel',
      'Audit Log',
      'Reminder Jatuh Tempo',
    ],
  },

  // ──────────────────────────────────────────
  // TEKS DASHBOARD
  // ──────────────────────────────────────────
  dashboard: {
    greeting:          (name) => `Selamat datang, ${name}! 👋`,
    subtitle:          (orgName) => `Ringkasan keuangan ${orgName}`,
    chartTitle:        (year) => `Arus Keuangan ${year}`,
    chartSubtitle:     'Pemasukan vs Pengeluaran per bulan',
    categoryChartTitle:'Pengeluaran per Kategori',
    recentTxTitle:     'Transaksi Terbaru',
    quickSummary:      'Ringkasan Cepat',
    netBalance:        'Saldo Bersih',
    noOrgTitle:        (name) => `Selamat datang, ${name}!`,
    noOrgDesc:         'Anda belum bergabung ke organisasi manapun. Buat organisasi baru atau minta diundang.',
    noTxTitle:         'Belum ada transaksi',
    noTxDesc:          'Tambahkan transaksi pertama Anda',
    monthNames:        ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],
  },

  // ──────────────────────────────────────────
  // TEKS NOTIFIKASI WHATSAPP
  // ──────────────────────────────────────────
  wa: {
    header:          (orgName) => `🔔 *OFMS | ${orgName}*`,
    divider:         '━━━━━━━━━━━━━━━━',
    footer:          '_Sistem OFMS — Jangan balas pesan ini_',
    broadcastHeader: (orgName) => `📢 *Broadcast dari ${orgName}*`,
    delayInfo:       'Delay 2 detik antar pesan untuk menghindari spam filter WA',
  },

  // ──────────────────────────────────────────
  // TEKS INVOICE (PDF)
  // ──────────────────────────────────────────
  invoice: {
    prefix:      'INV',       // Format: INV-202506-0001
    billToLabel: 'TAGIHAN KEPADA:',
    totalLabel:  'TOTAL',
    notesLabel:  'CATATAN:',
    footerText:  'Dokumen ini dibuat secara otomatis oleh OFMS v2',
    systemName:  'Organization Finance Management System',
  },

  // ──────────────────────────────────────────
  // PESAN TOAST / ERROR
  // ──────────────────────────────────────────
  messages: {
    loadError:      'Gagal memuat data',
    saveSuccess:    'Data berhasil disimpan',
    deleteSuccess:  'Data berhasil dihapus',
    deleteConfirm:  'Data ini akan dihapus permanen. Lanjutkan?',
    loginFailed:    'Login gagal',
    sessionExpired: 'Sesi berakhir, silakan login kembali',
    notMember:      'Anda bukan anggota organisasi ini',
    noOrg:          'Pilih organisasi terlebih dahulu',
    noPermission:   'Anda tidak memiliki akses untuk fitur ini',
    networkError:   'Koneksi bermasalah, coba lagi',
  },

  // ──────────────────────────────────────────
  // KATEGORI DEFAULT (saat buat org baru)
  // ──────────────────────────────────────────
  defaultCategories: [
    { name: 'Iuran Anggota', type: 'income',  color: '#10b981', icon: 'dollar-sign' },
    { name: 'Donasi',        type: 'income',  color: '#3b82f6', icon: 'heart'       },
    { name: 'Sponsor',       type: 'income',  color: '#8b5cf6', icon: 'briefcase'   },
    { name: 'Operasional',   type: 'expense', color: '#ef4444', icon: 'settings'    },
    { name: 'Konsumsi',      type: 'expense', color: '#f59e0b', icon: 'coffee'      },
    { name: 'Perlengkapan',  type: 'expense', color: '#ec4899', icon: 'package'     },
    { name: 'Transport',     type: 'expense', color: '#14b8a6', icon: 'truck'       },
    { name: 'Lain-lain',     type: 'expense', color: '#94a3b8', icon: 'more-horizontal' },
  ],

  // ──────────────────────────────────────────
  // PILIHAN MATA UANG
  // ──────────────────────────────────────────
  currencies: [
    { value: 'IDR', label: 'IDR — Rupiah Indonesia' },
    { value: 'USD', label: 'USD — US Dollar'         },
    { value: 'MYR', label: 'MYR — Malaysian Ringgit' },
    { value: 'SGD', label: 'SGD — Singapore Dollar'  },
    { value: 'EUR', label: 'EUR — Euro'               },
    { value: 'GBP', label: 'GBP — British Pound'     },
  ],

  // ──────────────────────────────────────────
  // FOOTER & COPYRIGHT
  // ──────────────────────────────────────────
  footer: {
    copyright: '© 2025 OFMS v2',
    poweredBy: 'Powered by OFMS',
  },
};

export default APP_CONFIG;
