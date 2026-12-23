import { useEffect, useState } from "react";
import {
  Edit3,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  MapPin,
  FileText,
} from "lucide-react";
import AiOrderAssistant from "./AiOrderAssistant";
import { API_BASE_URL } from "../config/api";

const API_ORDERS_URL = `${API_BASE_URL}/orders`;
const STATUS_FILTERS = ["Semua", "Diproses", "Dikirim", "Selesai"];

export default function OrderManagement({
  orders,
  authToken,
  currentUser,
  productsList,
  onRefresh,
  onOpenLogin,
  isConnected,
  isLoading,
  onNavigateToProducts,
}) {
  const [editingOrder, setEditingOrder] = useState(null);
  const [editAddress, setEditAddress] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState([]);
  const [feedback, setFeedback] = useState(null);

  // State untuk query lanjutan (statistik count & filter where)
  const [orderStats, setOrderStats] = useState(null);
  const [activeStatusFilter, setActiveStatusFilter] = useState("Semua");
  const [filteredOrders, setFilteredOrders] = useState(null);
  const [isFiltering, setIsFiltering] = useState(false);

  const fetchOrderStats = async () => {
    if (!authToken) {
      setOrderStats(null);
      return;
    }

    try {
      const response = await fetch(`${API_ORDERS_URL}/stats`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setOrderStats(data);
      }
    } catch {
      setOrderStats(null);
    }
  };

  const handleFilterStatus = async (status) => {
    setActiveStatusFilter(status);

    if (status === "Semua") {
      setFilteredOrders(null);
      return;
    }

    try {
      setIsFiltering(true);
      const response = await fetch(
        `${API_ORDERS_URL}/filter?status=${encodeURIComponent(status)}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        setFilteredOrders(data);
      }
    } catch {
      setFilteredOrders(orders.filter((item) => item.status === status));
    } finally {
      setIsFiltering(false);
    }
  };

  useEffect(() => {
    fetchOrderStats();
    if (activeStatusFilter !== "Semua" && authToken) {
      handleFilterStatus(activeStatusFilter);
    }
  }, [orders, authToken]);

  const displayedOrders =
    activeStatusFilter === "Semua" ? orders : filteredOrders ?? [];

  const handleOpenEdit = (order) => {
    setEditingOrder(order);
    setEditAddress(order.address || "");
    setEditNotes(order.notes || "");
    setFormErrors([]);
  };

  const handleCloseEdit = () => {
    setEditingOrder(null);
    setEditAddress("");
    setEditNotes("");
    setFormErrors([]);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingOrder) return;

    setIsSubmitting(true);
    setFormErrors([]);

    try {
      const response = await fetch(`${API_ORDERS_URL}/${editingOrder.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          address: editAddress.trim(),
          notes: editNotes.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (Array.isArray(data.message)) {
          setFormErrors(data.message);
        } else if (data.message) {
          setFormErrors([data.message]);
        } else {
          setFormErrors(["Gagal memperbarui pesanan."]);
        }
        setIsSubmitting(false);
        return;
      }

      setFeedback({
        type: "success",
        message: `Pesanan #${editingOrder.id} (${editingOrder.productName}) berhasil diperbarui!`,
      });

      handleCloseEdit();
      if (onRefresh) onRefresh();
      fetchOrderStats();
    } catch {
      setFormErrors(["Gagal terhubung ke server backend NestJS."]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteOrder = async (order) => {
    const confirmDelete = window.confirm(
      `Apakah Anda yakin ingin membatalkan pesanan #${order.id} (${order.productName})?`
    );
    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_ORDERS_URL}/${order.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await response.json();

      if (response.ok) {
        setFeedback({
          type: "success",
          message: data.message || `Pesanan #${order.id} berhasil dibatalkan.`,
        });
        if (onRefresh) onRefresh();
        fetchOrderStats();
      } else {
        setFeedback({
          type: "error",
          message: data.message || "Gagal membatalkan pesanan.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal terhubung ke backend. Pastikan server NestJS aktif.",
      });
    }
  };

  if (!authToken) {
    return (
      <section className="page-section">
        <div className="page-header" style={{ marginBottom: "20px" }}>
          <span className="section-kicker">STATUS BELANJA</span>
          <h1>Pemesanan Saya</h1>
          <p>Masuk ke akun Storeku untuk melihat dan mengelola pesanan belanja kamu.</p>
        </div>

        <div className="order-empty">
          <div className="order-empty-icon">🔒</div>
          <h2>Silakan Login Terlebih Dahulu</h2>
          <p>
            Masuk ke akun Storeku kamu untuk melihat riwayat pesanan, mengubah alamat pengiriman, atau membatalkan pesanan.
          </p>
          <button
            type="button"
            className="primary-page-button"
            onClick={onOpenLogin}
          >
            Masuk / Daftar Akun
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="page-header" style={{ marginBottom: "20px" }}>
        <div className="order-page-header">
          <div>
            <span className="section-kicker">STATUS BELANJA</span>
            <h1>Pemesanan Saya</h1>
            <p>
              Kelola dan pantau status pesanan belanja kamu di Storeku.
            </p>
          </div>

          <div className="order-header-actions">
            <button
              type="button"
              onClick={() => {
                if (onRefresh) onRefresh();
                fetchOrderStats();
              }}
              className="see-all-button"
              style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}
              title="Refresh Data Pesanan"
            >
              <RefreshCw size={16} className={isLoading || isFiltering ? "spin-icon" : ""} />
              Refresh Pesanan
            </button>

            <button
              type="button"
              onClick={onNavigateToProducts}
              className="primary-page-button"
            >
              + Pesan Produk Lain
            </button>
          </div>
        </div>

        {/* Tampilkan peringatan hanya jika server sedang tidak aktif */}
        {!isConnected && (
          <div style={{ marginTop: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span
              style={{
                display: "inline-block",
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: "#ef4444",
                flexShrink: 0,
              }}
            />
            <small style={{ color: "#dc2626", fontWeight: "600" }}>
              Gagal terhubung ke server. Pastikan server backend aktif.
            </small>
          </div>
        )}
      </div>

      {/* Asisten Pesan Cepat AI (Human-in-the-Loop) */}
      <AiOrderAssistant
        authToken={authToken}
        currentUser={currentUser}
        productsList={productsList}
        onOrderSaved={() => {
          if (onRefresh) onRefresh();
          fetchOrderStats();
        }}
      />

      {/* Ringkasan Statistik Pesanan (Endpoint GET /orders/stats) */}
      {orderStats && (
        <div className="order-stats-grid">
          <div className="order-stat-card">
            <span className="order-stat-label">Total Pesanan</span>
            <strong className="order-stat-value">{orderStats.totalOrders}</strong>
          </div>
          <div className="order-stat-card">
            <span className="order-stat-label">Sedang Diproses</span>
            <strong className="order-stat-value" style={{ color: "#b45309" }}>
              {orderStats.byStatus?.Diproses ?? 0}
            </strong>
          </div>
          <div className="order-stat-card">
            <span className="order-stat-label">Dalam Pengiriman</span>
            <strong className="order-stat-value" style={{ color: "#4338ca" }}>
              {orderStats.byStatus?.Dikirim ?? 0}
            </strong>
          </div>
          <div className="order-stat-card">
            <span className="order-stat-label">Total Belanja</span>
            <strong className="order-stat-value" style={{ color: "#9b5d79" }}>
              Rp {(orderStats.totalSpending ?? 0).toLocaleString("id-ID")}
            </strong>
          </div>
        </div>
      )}

      {/* Filter Status Pesanan (Endpoint GET /orders/filter?status=...) */}
      <div className="order-filter-bar">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => handleFilterStatus(status)}
            className={`order-filter-chip ${activeStatusFilter === status ? "active" : ""}`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: feedback.type === "success" ? "#ecfdf5" : "#fef2f2",
            border: `1px solid ${feedback.type === "success" ? "#a7f3d0" : "#fecaca"}`,
            color: feedback.type === "success" ? "#065f46" : "#991b1b",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {feedback.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", fontWeight: "bold" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Konten Pesanan */}
      {displayedOrders.length === 0 ? (
        <div className="order-empty">
          <div className="order-empty-icon">🛍️</div>
          <h2>
            {activeStatusFilter === "Semua"
              ? "Belum Ada Pesanan"
              : `Tidak Ada Pesanan Berstatus "${activeStatusFilter}"`}
          </h2>
          <p>
            {activeStatusFilter === "Semua"
              ? "Kamu belum memiliki pesanan aktif. Yuk, pilih produk yang kamu suka di katalog!"
              : "Coba pilih filter status lain atau buat pesanan baru dari katalog."}
          </p>
          <button
            type="button"
            className="primary-page-button"
            onClick={
              activeStatusFilter === "Semua"
                ? onNavigateToProducts
                : () => handleFilterStatus("Semua")
            }
          >
            {activeStatusFilter === "Semua" ? "Mulai Belanja" : "Tampilkan Semua Pesanan"}
          </button>
        </div>
      ) : (
        <div className="order-list" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {displayedOrders.map((order) => {
            const formattedTotal =
              typeof order.totalPrice === "number"
                ? `Rp ${order.totalPrice.toLocaleString("id-ID")}`
                : typeof order.price === "number"
                  ? `Rp ${order.price.toLocaleString("id-ID")}`
                  : order.price;

            return (
              <div key={order.id} className="order-card-item">
                {/* Gambar Produk */}
                <img
                  src={
                    order.image ||
                    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop"
                  }
                  alt={order.productName}
                  className="order-card-thumb"
                />

                {/* Detail Pesanan */}
                <div className="order-card-info">
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "#6b7280" }}>
                      PESANAN #{order.id}
                    </span>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: "600",
                        backgroundColor:
                          order.status === "Selesai"
                            ? "#dcfce7"
                            : order.status === "Dikirim"
                              ? "#e0e7ff"
                              : "#fef3c7",
                        color:
                          order.status === "Selesai"
                            ? "#15803d"
                            : order.status === "Dikirim"
                              ? "#4338ca"
                              : "#b45309",
                      }}
                    >
                      ● {order.status || "Diproses"}
                    </span>
                  </div>

                  <h3 style={{ margin: "0 0 6px 0", fontSize: "17px", fontWeight: "700", color: "#111827" }}>
                    {order.productName}
                  </h3>

                  <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", fontSize: "13px", color: "#4b5563" }}>
                    <span>
                      Jumlah: <strong>{order.quantity || 1} barang</strong>
                    </span>
                    <span>
                      Total: <strong style={{ color: "#ea580c" }}>{formattedTotal}</strong>
                    </span>
                    <span>
                      Pemesan: <strong>{order.customerName || "Marta"}</strong>
                    </span>
                  </div>

                  {/* Alamat & Catatan */}
                  <div style={{ marginTop: "8px", fontSize: "12px", color: "#6b7280", display: "flex", flexDirection: "column", gap: "3px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <MapPin size={13} style={{ color: "#9ca3af", flexShrink: 0 }} />
                      <span>Alamat: <strong>{order.address}</strong></span>
                    </div>
                    {order.notes && (
                      <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <FileText size={13} style={{ color: "#9ca3af", flexShrink: 0 }} />
                        <span>Catatan: <em>{order.notes}</em></span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tombol Aksi (Ubah & Batalkan) */}
                <div className="order-card-actions">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(order)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #d1d5db",
                      backgroundColor: "#f9fafb",
                      fontSize: "13px",
                      fontWeight: "600",
                      color: "#374151",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      transition: "all 0.2s",
                    }}
                  >
                    <Edit3 size={14} /> Ubah Alamat
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(order)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #fecaca",
                      backgroundColor: "#fef2f2",
                      fontSize: "13px",
                      fontWeight: "600",
                      color: "#dc2626",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      transition: "all 0.2s",
                    }}
                  >
                    <Trash2 size={14} /> Batalkan
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Edit Alamat / Catatan Pesanan */}
      {editingOrder && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              maxWidth: "480px",
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "bold", margin: 0 }}>
                Ubah Alamat / Catatan Pesanan #{editingOrder.id}
              </h2>
              <button
                type="button"
                onClick={handleCloseEdit}
                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#6b7280" }}
              >
                ✕
              </button>
            </div>

            {formErrors.length > 0 && (
              <div
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  backgroundColor: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  marginBottom: "14px",
                  fontSize: "13px",
                }}
              >
                {formErrors.map((err, idx) => (
                  <div key={idx}>• {err}</div>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveEdit}>
              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
                  Alamat Pengiriman Baru <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Masukkan alamat pengiriman baru (minimal 5 karakter)..."
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "14px" }}
                />
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
                  Catatan untuk Penjual (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Titip di satpam / ganti ukuran XL"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #d1d5db", fontSize: "14px" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={handleCloseEdit}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                    backgroundColor: "#f9fafb",
                    color: "#374151",
                    cursor: "pointer",
                    fontSize: "14px",
                  }}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="primary-page-button"
                  style={{ padding: "8px 20px", fontSize: "14px" }}
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
