import { useState } from "react";
import { API_BASE_URL } from "../config/api";

const API_AUTH_URL = `${API_BASE_URL}/auth`;

function LoginForm({ onBack, onLoginSuccess, t }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const switchMode = (newMode) => {
    setMode(newMode);
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (mode === "register") {
        const res = await fetch(`${API_AUTH_URL}/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim() || undefined,
            address: address.trim() || undefined,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          if (res.status === 429) {
            setErrorMessage(
              "Terlalu banyak percobaan registrasi. Tunggu sebentar lalu coba lagi."
            );
          } else {
            const msg = Array.isArray(data.message)
              ? data.message.join(", ")
              : data.message;
            setErrorMessage(msg || "Registrasi gagal.");
          }
          return;
        }

        setSuccessMessage(
          data.message || "Registrasi berhasil! Silakan login dengan akun kamu."
        );
        setPassword("");
        setMode("login");
        return;
      }

      // Mode Login -> POST /auth/login
      const res = await fetch(`${API_AUTH_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
          setErrorMessage(
            "Terlalu banyak percobaan login (429 Too Many Requests). Coba lagi dalam 1 menit."
          );
        } else {
          const msg = Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message;
          setErrorMessage(msg || "Email atau password salah.");
        }
        return;
      }

      if (onLoginSuccess && data.accessToken) {
        onLoginSuccess(data.user, data.accessToken);
      }
    } catch {
      setErrorMessage(
        "Gagal terhubung ke server backend. Pastikan server NestJS aktif di port 3000."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="login-page">
      <div className="login-card">
        <div className="login-header">
          <span className="section-kicker">
            {t?.authKicker || "AKUN STOREKU"}
          </span>
          <h1>{mode === "login" ? "Masuk ke Storeku" : "Daftar Akun Baru"}</h1>
          <p>
            {mode === "login"
              ? "Masuk menggunakan email dan password untuk mengakses pesanan kamu."
              : "Buat akun pembeli Storeku agar pesanan tersimpan dengan aman."}
          </p>
        </div>

        {/* Tab Switcher Login / Register */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            marginBottom: "18px",
            padding: "4px",
            backgroundColor: "#f8f1f5",
            borderRadius: "10px",
          }}
        >
          <button
            type="button"
            onClick={() => switchMode("login")}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              border: "none",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              backgroundColor: mode === "login" ? "#9b5d79" : "transparent",
              color: mode === "login" ? "#ffffff" : "#6b5563",
            }}
          >
            Masuk (Login)
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              border: "none",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              backgroundColor: mode === "register" ? "#9b5d79" : "transparent",
              color: mode === "register" ? "#ffffff" : "#6b5563",
            }}
          >
            Daftar (Register)
          </button>
        </div>

        {errorMessage && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#065f46",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          {mode === "register" && (
            <div className="form-group">
              <label htmlFor="auth-name">
                Nama Lengkap <span style={{ color: "red" }}>*</span>
              </label>
              <input
                id="auth-name"
                type="text"
                placeholder="Contoh: Marta Safitri"
                required
                minLength={3}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">
              Email <span style={{ color: "red" }}>*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              placeholder="Contoh: marta@storeku.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">
              Password <span style={{ color: "red" }}>*</span>
            </label>
            <input
              id="auth-password"
              type="password"
              placeholder="Minimal 6 karakter"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {mode === "register" && (
            <>
              <div className="form-group">
                <label htmlFor="auth-phone">No. HP / WhatsApp (Opsional)</label>
                <input
                  id="auth-phone"
                  type="tel"
                  placeholder="Contoh: 0812-3456-7890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="auth-address">Alamat Pengiriman (Opsional)</label>
                <textarea
                  id="auth-address"
                  rows={2}
                  placeholder="Contoh: Jl. Merdeka No. 45, Jakarta Selatan"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                    fontSize: "14px",
                  }}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="primary-page-button"
            style={{ width: "100%", marginTop: "10px" }}
          >
            {isLoading
              ? "Memproses..."
              : mode === "login"
                ? "Masuk Sekarang"
                : "Daftar Akun"}
          </button>
        </form>

        <button type="button" className="back-button" onClick={onBack}>
          ← {t?.cancel || "Kembali"}
        </button>
      </div>
    </section>
  );
}

export default LoginForm;
