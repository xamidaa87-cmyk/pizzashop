import React, { useEffect, useState } from 'react';
import {
  acceptWorkerOrder,
  deliverWorkerOrder,
  extractList,
  getSharedOrders,
  getWorkerOrders,
  releaseWorkerOrder,
  saveSharedOrders,
} from '../config/request';

export default function WorkerLayout({ session, onLogout, onGoHome }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadOrders() {
    setLoading(true);
    let backendOrders = [];
    try {
      const [availRes, mineRes] = await Promise.allSettled([
        getWorkerOrders('available'),
        getWorkerOrders('mine'),
      ]);
      const avail =
        availRes.status === 'fulfilled'
          ? extractList(availRes.value, ['orders', 'data', 'items'])
          : [];
      const mine =
        mineRes.status === 'fulfilled'
          ? extractList(mineRes.value, ['orders', 'data', 'items'])
          : [];
      backendOrders = [...mine, ...avail];
    } catch {
      // Backend token bo'lmasa lokal buyurtmalarni ko'rsatadi
    }

    const localOrders = getSharedOrders();
    const mapById = new Map();
    [...backendOrders, ...localOrders].forEach((o) => {
      const id = String(o.id ?? o._id);
      if (!mapById.has(id)) {
        mapById.set(id, {
          ...o,
          id,
          customerName: o.customerName || o.customer_name || o.name || "Noma'lum",
          phone: o.phone || o.customerPhone || o.customer_phone || '-',
          address: o.address || o.deliveryAddress || o.delivery_address || '-',
          items: Array.isArray(o.items) ? o.items : [],
          totalAmount: Number(o.totalAmount ?? o.total ?? 0),
          status: o.status || 'new',
        });
      }
    });

    setOrders(Array.from(mapById.values()));
    setLoading(false);
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleAction(orderId, action) {
    try {
      if (action === 'accept') await acceptWorkerOrder(orderId);
      if (action === 'deliver') await deliverWorkerOrder(orderId);
      if (action === 'release') await releaseWorkerOrder(orderId);
    } catch {
      // Env-local rejimda ham status yangilanadi
    }

    const nextStatus =
      action === 'accept' ? 'delivering' : action === 'deliver' ? 'delivered' : 'preparing';

    const updatedLocal = getSharedOrders().map((o) =>
      String(o.id) === String(orderId) ? { ...o, status: nextStatus } : o
    );
    saveSharedOrders(updatedLocal);

    setOrders((prev) =>
      prev.map((o) => (String(o.id) === String(orderId) ? { ...o, status: nextStatus } : o))
    );
  }

  return (
    <div className="min-h-screen bg-[#180700] text-white">
      <div className="mx-auto max-w-4xl px-3 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#3a1604] bg-[#1d0901] p-4">
          <div>
            <h1 className="text-lg font-extrabold text-[#ff5d00]">Worker Panel</h1>
            <p className="text-xs text-stone-400">
              Yetkazib beruvchi: {session?.username} • Jami buyurtmalar: {orders.length}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadOrders}
              className="rounded-full border border-[#ff5d00] px-4 py-1.5 text-xs font-bold text-[#ff5d00] hover:bg-[#ff5d00] hover:text-white"
            >
              Yangilash
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="rounded-full border border-[#3a1604] px-4 py-1.5 text-xs font-bold text-stone-300 hover:text-white"
            >
              Home
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-full bg-[#2e1002] px-4 py-1.5 text-xs font-bold text-stone-200 hover:bg-red-600 hover:text-white"
            >
              Chiqish
            </button>
          </div>
        </div>

        {loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-[#220a01]" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-[#3a1604] bg-[#1d0901] p-6 text-center text-xs text-stone-400">
            Hozircha qabul qilingan buyurtmalar yo‘q.
          </p>
        ) : (
          <div className="mt-6 space-y-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-2xl border border-[#3a1604] bg-[#1d0901] p-4 text-xs shadow-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2e1002] pb-2.5">
                  <span className="text-sm font-extrabold text-white">Buyurtma #{ord.id}</span>
                  <span className="rounded-full bg-[#ff5d00] px-3 py-0.5 text-[11px] font-bold uppercase text-white">
                    {ord.status}
                  </span>
                </div>

                {/* Mijoz ma'lumotlari: Ismi, Telefon raqami, Manzili */}
                <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-[#3a1604] bg-[#140600] p-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] text-stone-400">Mijoz ismi:</p>
                    <p className="font-bold text-white">{ord.customerName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-stone-400">Telefon raqami:</p>
                    <p className="font-bold text-[#ff5d00]">{ord.phone}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-stone-400">Manzil:</p>
                    <p className="font-bold text-white">{ord.address}</p>
                  </div>
                </div>

                {/* Nima buyurtma qilinganligi */}
                <div className="mt-3 rounded-xl border border-[#3a1604] bg-[#140600] p-3">
                  <p className="mb-1.5 text-[11px] font-bold text-stone-300">
                    Buyurtma tarkibi:
                  </p>
                  {ord.items.length === 0 ? (
                    <p className="text-stone-400">Mahsulotlar ro‘yxati ko‘rsatilmagan</p>
                  ) : (
                    ord.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between py-0.5 text-stone-200">
                        <span>
                          {item.name} ({item.size || '28'} sm) × {item.qty || 1}
                        </span>
                        <span className="font-bold text-[#ff5d00]">
                          {(Number(item.price || 0) * Number(item.qty || 1)).toFixed(2)}$
                        </span>
                      </div>
                    ))
                  )}
                  <div className="mt-2 flex justify-between border-t border-[#2e1002] pt-1.5 font-extrabold text-white">
                    <span>Jami summa:</span>
                    <span className="text-[#ff5d00]">{Number(ord.totalAmount).toFixed(2)}$</span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction(ord.id, 'accept')}
                    className="rounded-full bg-[#ff5d00] px-4 py-1.5 text-[11px] font-bold text-white hover:bg-[#e55200]"
                  >
                    Olish (delivering)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(ord.id, 'deliver')}
                    className="rounded-full border border-emerald-500/60 bg-emerald-950/40 px-4 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-600 hover:text-white"
                  >
                    Yetkazildi (delivered)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(ord.id, 'release')}
                    className="rounded-full border border-[#3a1604] px-4 py-1.5 text-[11px] font-bold text-stone-300 hover:border-[#ff5d00]"
                  >
                    Voz kechish
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
