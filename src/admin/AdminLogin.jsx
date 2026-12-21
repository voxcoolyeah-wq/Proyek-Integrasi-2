
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminLogin.css";
import { CalmMindMark } from '../components/CalmMindLogo'

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = (event) => {
    event.preventDefault();
    setError("");

    // Akun demo untuk pengembangan frontend
    if (
      email.trim().toLowerCase() === "admin@calmmind.com" &&
      password === "Admin123!"
    ) {
      localStorage.setItem("calmmindAdminLoggedIn", "true");
      navigate("/admin/dashboard");
    } else {
      setError("Email atau password admin tidak sesuai.");
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-brand">
          <CalmMindMark size={48} />
          <div>
            <h1>CalmMind</h1>
            <p>Admin Management System</p>
          </div>
        </div>

        <div className="admin-login-heading">
          <span className="admin-login-label">ADMINISTRATOR</span>
          <h2>Selamat Datang</h2>
          <p>Silakan masuk untuk mengelola platform CalmMind.</p>
        </div>

        <form onSubmit={handleLogin}>
          <div className="admin-form-group">
            <label htmlFor="admin-email">Email Admin</label>
            <input
              id="admin-email"
              type="email"
              placeholder="Masukkan email admin"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-password">Password</label>
            <div className="admin-password-wrapper">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="admin-show-password"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
              >
                {showPassword ? "Sembunyikan" : "Lihat"}
              </button>
            </div>
          </div>

          {error && (
            <div className="admin-login-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="admin-login-button">
            Masuk ke Dashboard
          </button>
        </form>

        <div className="admin-login-footer">
          <span className="admin-lock-icon">🔒</span>
          Area khusus administrator CalmMind
        </div>
      </section>

      <p className="admin-login-copyright">
        © {new Date().getFullYear()} CalmMind. All rights reserved.
      </p>
    </main>
  );
}
