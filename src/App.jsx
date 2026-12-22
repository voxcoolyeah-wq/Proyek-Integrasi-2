
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { CalmMindMark } from './components/CalmMindLogo'

// Halaman utama dan autentikasi
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'

// Halaman pengguna
import Dashboard from './pages/Dashboard'
import SelfAssessment from './pages/SelfAssessment'
import MoodTracker from './pages/MoodTracker'
import Konsultasi from './pages/Konsultasi'
import Artikel from './pages/Artikel'
import Profile from './pages/Profile'
import Community from './pages/Community'
import Berlangganan from './pages/Berlangganan'
import KonsultasiKhusus from './pages/KonsultasiKhusus'

// Halaman admin
import AdminDashboard from './admin/AdminDashboard'
import AdminUsers from './admin/AdminUsers'
import AdminPartners from './admin/AdminPartners'
import AdminContent from './admin/AdminContent'
import AdminSubscriptions from './admin/AdminSubscriptions'
import AdminConsultations from './admin/AdminConsultations'
import AdminCommunity from './admin/AdminCommunity'
import AdminAccount from './admin/AdminAccount'
import AdminFinance from './admin/AdminFinance'
import AdminReports from './admin/AdminReports'

// Halaman mitra
import MitraDashboard from './Mitra/MitraDashboard'
import MitraConsultation from './Mitra/MitraConsultation'
import MitraSchedule from './Mitra/MitraSchedule'
import MitraProfile from './Mitra/MitraProfile'
import MitraFinance from './Mitra/MitraFinance'

// Ruang video call (User dan Mitra)
import CallRoom from './call/CallRoom'

// Tata letak bersama dimuat terakhir agar menyeragamkan semua halaman
import './styles/layout.css'

function NotFound() {
  return (
    <main className="cm-status-page">
      <div className="cm-status-card">
        <div className="cm-status-icon"><CalmMindMark size={72} /></div>
        <span className="cm-status-code">ERROR 404</span>
        <h1>Halaman tidak ditemukan</h1>
        <p>Sepertinya halaman yang kamu cari sudah dipindahkan atau tidak tersedia.</p>
        <div className="cm-status-actions">
          <Link to="/" className="cm-btn cm-btn-primary">Kembali ke Beranda</Link>
        </div>
      </div>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* HALAMAN UTAMA DAN AUTENTIKASI */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* HALAMAN PENGGUNA */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/self-assessment" element={<SelfAssessment />} />
        <Route path="/mood-tracker" element={<MoodTracker />} />
        <Route path="/konsultasi" element={<Konsultasi />} />
        <Route path="/artikel" element={<Artikel />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/community" element={<Community />} />
        <Route path="/berlangganan" element={<Berlangganan />} />
        <Route path="/konsultasi-khusus" element={<KonsultasiKhusus />} />

        {/* RUANG VIDEO CALL, dipakai User dan Mitra */}
        <Route path="/ruang-video/:consultationId" element={<CallRoom />} />

        {/* HALAMAN MITRA */}
        <Route
          path="/mitra/dashboard"
          element={<MitraDashboard />}
        />

        <Route
          path="/mitra/konsultasi"
          element={<MitraConsultation />}
        />

        <Route
          path="/mitra/jadwal"
          element={<MitraSchedule />}
        />

        <Route
          path="/mitra/keuangan"
          element={<MitraFinance />}
        />

        <Route
          path="/mitra/profile"
          element={<MitraProfile />}
        />

        {/* HALAMAN ADMIN */}
        <Route
          path="/admin/dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="/admin/users"
          element={<AdminUsers />}
        />

        <Route
          path="/admin/partners"
          element={<AdminPartners />}
        />

        <Route
          path="/admin/content"
          element={<AdminContent />}
        />

        <Route
          path="/admin/langganan"
          element={<AdminSubscriptions />}
        />

        <Route
          path="/admin/konsultasi"
          element={<AdminConsultations />}
        />

        <Route
          path="/admin/community"
          element={<AdminCommunity />}
        />

        <Route
          path="/admin/keuangan"
          element={<AdminFinance />}
        />

        <Route
          path="/admin/laporan"
          element={<AdminReports />}
        />

        <Route
          path="/admin/akun"
          element={<AdminAccount />}
        />

        {/* HALAMAN TIDAK DITEMUKAN */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  )
}

export default App