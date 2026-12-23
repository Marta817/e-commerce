import { useState } from "react";
import { Sparkles, CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import { API_BASE_URL } from "../config/api";

const API_AI_URL = `${API_BASE_URL}/ai/parse-order`;
const API_ORDERS_URL = `${API_BASE_URL}/orders`;

export default function AiOrderAssistant({
  authToken,
  currentUser,
  productsList,
  onOrderSaved,
}) {
  const [promptText, setPromptText] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [aiError, setAiError] = useState("");

  // State draf hasil AI (Human-in-the-Loop: hanya draf sampai user klik Konfirmasi)
  const [draft, setDraft] = useState(null);
  const [aiWarnings, setAiWarnings] = useState([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [confirmSuccess, setConfirmSuccess] = useState("");

  const handleGenerateDraft = async (e) => {
    e.preventDefault();
    if (!promptText.trim() || promptText.trim().length < 5) {
      setAiError("Tulis teks pesanan minimal 5 karakter.");
      return;
    }

    setIsParsing(true);
    setAiError("");
    setConfirmError("");
    setConfirmSuccess("");
    setAiWarnings([]);

    try {
      const response = await fetch(API_AI_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          text: promptText.trim(),
          defaultAddress: currentUser?.address || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;
        setAiError(
          msg || "Layanan AI sedang tidak tersedia. Silakan isi pesanan secara manual."
        );
        setDraft(null);
        return;
      }

      setDraft({
        productName: data.draft.productName,
        price: data.draft.price,
        quantity: data.draft.quantity,
        address: data.draft.address,
        notes: data.draft.notes,
        image: data.draft.image,
      });
      setAiWarnings(data.meta?.warnings || []);
    } catch {
      setAiError(
        "Gagal terhubung ke server backend saat memanggil fitur AI. Pastikan server NestJS aktif."
      );
      setDraft(null);
    } finally {
      setIsParsing(false);
    }
  };

  const handleChangeProduct = (selectedName) => {
    if (!draft) return;
    const found = (productsList || []).find((p) => p.name === selectedName);
    setDraft({
      ...draft,
      productName: selectedName,
      price: found && typeof found.price === "number" ? found.price : draft.price,
      image: found?.image || draft.image,
    });
  };

  // Human-in-the-Loop: data BARU disimpan ke PostgreSQL setelah user klik tombol konfirmasi ini
  const handleConfirmSaveOrder = async (e) => {
    e.preventDefault();
    if (!draft) return;

    setIsConfirming(true);
    setConfirmError("");
    setConfirmSuccess("");

    try {
      const response = await fetch(API_ORDERS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          customerName: currentUser?.name || "Marta Safitri",
          productName: draft.productName,
          price: Number(draft.price),
          quantity: Number(draft.quantity) || 1,
          address: draft.address.trim(),
          notes: draft.notes.trim() || undefined,
          image: draft.image,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;
        setConfirmError(msg || "Gagal menyimpan pesanan ke database.");
        return;
      }

      setConfirmSuccess(
        `Pesanan #${data.id} (${data.productName}) berhasil dikonfirmasi dan disimpan!`
      );
      setDraft(null);
      setAiWarnings([]);
      setPromptText("");
      if (onOrderSaved) onOrderSaved();
    } catch {
      setConfirmError("Gagal terhubung ke server backend saat menyimpan pesanan.");
    } finally {
      setIsConfirming(false);
    }
  };

  const estimatedTotal = draft
    ? (Number(draft.price) || 0) * (Number(draft.quantity) || 1)
    : 0;

  return (
    <div className="ai-assistant-card">
      <div className="ai-assistant-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Sparkles size={18} style={{ color: "#9b5d79" }} />
          <h3 style={{ margin: 0, fontSize: "16px", color: "#25233a" }}>
            Asisten Pesan Cepat (AI)
          </h3>
        </div>
        <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#6b7280" }}>
          Tulis keinginan pesanan kamu dengan bahasa santai, lalu AI akan menyiapkan draf form untuk kamu cek sebelum disimpan.
        </p>
      </div>

      <form onSubmit={handleGenerateDraft} className="ai-prompt-form">
        <textarea
          rows={2}
          placeholder="Contoh: Mau pesan 2 jaket leather ukuran L warna hitam kirim ke Jl. Sudirman No. 15 Bandung, bungkus kado"
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          maxLength={500}
          className="ai-prompt-textarea"
        />
        <div className="ai-prompt-actions">
          <small style={{ color: "#9ca3af" }}>{promptText.length}/500 karakter</small>
          <button
            type="submit"
            disabled={isParsing}
            className="primary-page-button"
            style={{ padding: "8px 18px", fontSize: "13px" }}
          >
            {isParsing ? "Memproses draf AI..." : "Buat Draf dengan AI"}
          </button>
        </div>
      </form>

      {/* Error jelas jika API key rusak / layanan AI bermasalah (tidak crash) */}
      {aiError && (
        <div className="ai-alert ai-alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{aiError}</span>
        </div>
      )}

      {/* Notifikasi sukses setelah user klik Konfirmasi */}
      {confirmSuccess && (
        <div className="ai-alert ai-alert-success">
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{confirmSuccess}</span>
        </div>
      )}

      {/* Form Draf AI (Human-in-the-Loop) */}
      {draft && (
        <div className="ai-draft-panel">
          <div className="ai-draft-badge">
            Draf dari AI (Belum Disimpan) - Periksa dulu sebelum konfirmasi
          </div>

          {aiWarnings.length > 0 && (
            <div className="ai-alert ai-alert-warning">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
              <div>
                {aiWarnings.map((warn, idx) => (
                  <div key={idx}>{warn}</div>
                ))}
              </div>
            </div>
          )}

          {confirmError && (
            <div className="ai-alert ai-alert-error">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>{confirmError}</span>
            </div>
          )}

          <form onSubmit={handleConfirmSaveOrder} className="ai-draft-form">
            <div className="ai-draft-grid">
              <div>
                <label className="ai-field-label">Produk</label>
                <select
                  value={draft.productName}
                  onChange={(e) => handleChangeProduct(e.target.value)}
                  className="ai-field-input"
                >
                  {(productsList || []).map((p) => (
                    <option key={p.id || p.name} value={p.name}>
                      {p.name} - Rp {(typeof p.price === "number" ? p.price : 0).toLocaleString("id-ID")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="ai-field-label">Jumlah Beli</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={draft.quantity}
                  onChange={(e) =>
                    setDraft({ ...draft, quantity: Number(e.target.value) || 1 })
                  }
                  className="ai-field-input"
                />
              </div>
            </div>

            <div style={{ marginTop: "10px" }}>
              <label className="ai-field-label">Alamat Pengiriman</label>
              <input
                type="text"
                required
                minLength={5}
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="ai-field-input"
              />
            </div>

            <div style={{ marginTop: "10px" }}>
              <label className="ai-field-label">Catatan Pesanan</label>
              <input
                type="text"
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                className="ai-field-input"
              />
            </div>

            <div className="ai-draft-footer">
              <div style={{ fontSize: "14px", color: "#374151" }}>
                Estimasi Total:{" "}
                <strong style={{ color: "#9b5d79", fontSize: "16px" }}>
                  Rp {estimatedTotal.toLocaleString("id-ID")}
                </strong>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setAiWarnings([]);
                    setConfirmError("");
                  }}
                  className="ai-cancel-button"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isConfirming}
                  className="primary-page-button"
                  style={{ padding: "8px 18px", fontSize: "13px" }}
                >
                  {isConfirming ? "Menyimpan..." : "Konfirmasi & Simpan Pesanan"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

