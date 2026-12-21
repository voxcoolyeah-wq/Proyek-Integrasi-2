
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'

// Halaman utama dan autentikasi
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'

// Halaman pengguna
import Dashboard from './pages/Dashboard'
import SelfAssessment from './pages/SelfAssessment'
import MoodTracker from './pages/MoodTracker'
import Konsultasi from './pages/Konsultasi'
import Artikel from './pages/Artikel'
import Profile from './pages/Profile'
import Community from './pages/Community'

// Halaman admin
import AdminDashboard from './admin/AdminDashboard'
import AdminUsers from './admin/AdminUsers'
import AdminPartners from './admin/AdminPartners'
import AdminContent from './admin/AdminContent'

// Halaman mitra
import MitraDashboard from './Mitra/MitraDashboard'
import MitraConsultation from './Mitra/MitraConsultation'
import MitraSchedule from './Mitra/MitraSchedule'
import MitraProfile from './Mitra/MitraProfile'

function ComingSoon({ title }) {
  return (
    <main className="cm-status-page">
      <div className="cm-status-card">
        <div className="cm-status-icon">✦</div>
        <span className="cm-status-code">SEGERA HADIR</span>
        <h1>{title}</h1>
        <p>Fitur ini sedang dalam tahap pengembangan. Terima kasih sudah bersabar.</p>
        <div className="cm-status-actions">
          <Link to="/login" className="cm-btn cm-btn-primary">Kembali ke Masuk</Link>
          <Link to="/" className="cm-btn cm-btn-ghost">Beranda</Link>
        </div>
      </div>
    </main>
  )
}

function NotFound() {
  return (
    <main className="cm-status-page">
      <div className="cm-status-card">
        <div className="cm-status-icon">♡</div>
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

        <Route
          path="/forgot-password"
          element={<ComingSoon title="Lupa Password" />}
        />

        {/* HALAMAN PENGGUNA */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/self-assessment" element={<SelfAssessment />} />
        <Route path="/mood-tracker" element={<MoodTracker />} />
        <Route path="/konsultasi" element={<Konsultasi />} />
        <Route path="/artikel" element={<Artikel />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/community" element={<Community />} />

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

        {/* HALAMAN TIDAK DITEMUKAN */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  )
}

export default App