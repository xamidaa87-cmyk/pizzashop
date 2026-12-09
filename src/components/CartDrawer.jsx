import React, { useState } from "react";

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
  branches = [],
  selectedBranchId = "",
}) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.qty,
    0,
  );

  async function handleAccept(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (cart.length === 0) {
      setError("Avval menyudan kamida bitta pitsa tanlang.");
      return;
    }
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setError("Ism, telefon raqami va manzilni to'liq kiriting.");
      return;
    }

    setSubmitting(true);
    try {
      const branchId =
        cart[0]?.branchId || selectedBranchId || branches[0]?.id || "";
      await onSubmitOrder({
        branchId,
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        items: cart.map((c) => ({
          productId: c.id,
          name: c.name,
          size: c.size,
          price: c.price,
          qty: c.qty,
        })),
        totalAmount: total,
      });

      setCustomerName("");
      setPhone("");
      setAddress("");
      setSuccessMsg("Buyurtma qabul qilindi va workerga yuborildi!");
    } catch (err) {
      setError(err.message || "Buyurtma yuborishda xatolik");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        onClick={() => {
          setSuccessMsg("");
          onClose();
        }}
        className="fixed inset-0 bg-black/75 transition-opacity"
      />

      <aside className="animate-slide-left relative z-10 flex h-full w-full max-w-[340px] flex-col justify-between border-r border-[#3a1604] bg-[#180700] p-4 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2e1002] pb-3.5">
          <h2 className="text-base font-extrabold tracking-tight text-[#ff5d00]">
            Buyurtmalarim
          </h2>
          <button
            type="button"
            onClick={() => {
              setSuccessMsg("");
              onClose();
            }}
            aria-label="Yopish"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#4a1c06] text-xs text-[#ff5d00] transition hover:bg-[#ff5d00] hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="my-3 flex-1 overflow-y-auto pr-1">
          {successMsg && (
            <div className="mb-3 rounded-xl border border-emerald-700/60 bg-emerald-950/60 p-3 text-xs font-medium text-emerald-200">
              {successMsg}
            </div>
          )}

          {cart.length === 0 ? (
            <div className="flex h-full min-h-[180px] items-center justify-center text-center text-xs text-stone-400">
              Savat hozircha bo‘sh.
            </div>
          ) : (
            <div className="space-y-2.5">
              {cart.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#3a1604] bg-[#210a01] p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">
                      {item.name} ({item.size} sm)
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-[#ff5d00]">
                      {(Number(item.price) * item.qty).toFixed(2)}$
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.cartKey, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-[#4a1c06] text-xs font-bold text-stone-200 hover:border-[#ff5d00] hover:text-white"
                    >
                      -
                    </button>
                    <span className="w-4 text-center text-xs font-bold">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.cartKey, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ff5d00] text-xs font-bold text-white hover:bg-[#e55200]"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.cartKey)}
                      className="ml-1 text-xs text-stone-400 hover:text-red-400"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleAccept}
          className="space-y-2.5 border-t border-[#2e1002] pt-3"
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-stone-300">Jami:</span>
            <span className="text-sm font-extrabold text-[#ff5d00]">
              {total.toFixed(2)}$
            </span>
          </div>

          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Ism"
            className="w-full rounded-xl border border-[#3a1604] bg-[#210a01] px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#ff5d00] focus:outline-none"
          />

          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Telefon raqami"
            className="w-full rounded-xl border border-[#3a1604] bg-[#210a01] px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#ff5d00] focus:outline-none"
          />

          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Manzil"
            className="w-full rounded-xl border border-[#3a1604] bg-[#210a01] px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#ff5d00] focus:outline-none"
          />

          {error && (
            <p className="text-[11px] font-medium text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#ff5d00] py-2.5 text-xs font-extrabold text-white shadow-lg shadow-[#ff5d00]/30 transition hover:bg-[#e55200] disabled:opacity-60"
          >
            {submitting ? "Yuborilmoqda..." : "Qabul qilish"}
          </button>
        </form>
      </aside>
    </div>
  );
}
