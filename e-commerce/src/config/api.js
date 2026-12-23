// Konfigurasi URL API backend dari environment variable Vite
// Di lokal fallback ke http://localhost:3000, di production diisi lewat VITE_API_URL (Vercel/Netlify)
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

