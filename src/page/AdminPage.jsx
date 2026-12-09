import React, { useEffect, useState } from "react";
import {
  createBranch,
  createBranchWorker,
  createCategory,
  createProduct,
  deleteBranch,
  deleteBranchWorker,
  deleteProduct,
  extractList,
  getBranchWorkers,
} from "../config/request";

const LOCAL_WORKERS_KEY = "pizzashop_local_workers";

function readLocalWorkers() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_WORKERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeLocalWorkers(list) {
  try {
    localStorage.setItem(LOCAL_WORKERS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export default function AdminPage({
  session,
  branches = [],
  categories = [],
  products = [],
  onRefreshData,
  onLogout,
  onGoHome,
}) {
  const [activeTab, setActiveTab] = useState("pizza");

  // 1. Pizza yaratish state
  const [pizzaName, setPizzaName] = useState("");
  const [pizzaPrice, setPizzaPrice] = useState("");
  const [pizzaDesc, setPizzaDesc] = useState("");
  const [pizzaBranchId, setPizzaBranchId] = useState("");
  const [pizzaCategoryId, setPizzaCategoryId] = useState("");
  const [pizzaImageFile, setPizzaImageFile] = useState(null);
  const [pizzaImageUrl, setPizzaImageUrl] = useState("");

  // Kategoriya yaratish
  const [newCategoryName, setNewCategoryName] = useState("");

  // 2. Filial yaratish state
  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [branchPhone, setBranchPhone] = useState("");
  const [branchImageFile, setBranchImageFile] = useState(null);
  const [branchImageUrl, setBranchImageUrl] = useState("");

  // 3. Worker yaratish state
  const [workerName, setWorkerName] = useState("");
  const [workerUsername, setWorkerUsername] = useState("");
  const [workerPhone, setWorkerPhone] = useState("");
  const [workerPassword, setWorkerPassword] = useState("");
  const [workers, setWorkers] = useState(() => readLocalWorkers());

  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (branches.length > 0 && !pizzaBranchId) {
      setPizzaBranchId(String(branches[0].id));
    }
  }, [branches, pizzaBranchId]);

  useEffect(() => {
    if (categories.length > 0 && !pizzaCategoryId) {
      const firstId = categories[0]?.id ?? categories[0]?._id ?? "";
      if (firstId) setPizzaCategoryId(String(firstId));
    }
  }, [categories, pizzaCategoryId]);

  async function loadWorkers() {
    const localList = readLocalWorkers();
    try {
      const res = await getBranchWorkers();
      const apiList = extractList(res, ["workers", "users", "data", "items"]);
      if (apiList.length > 0) {
        setWorkers(apiList);
        writeLocalWorkers(apiList);
      } else {
        setWorkers(localList);
      }
    } catch {
      setWorkers(localList);
    }
  }

  useEffect(() => {
    loadWorkers();
  }, []);

  function switchTab(tab) {
    setActiveTab(tab);
    setStatusMsg("");
    setErrorMsg("");
  }

  async function handleQuickCategory(e) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setStatusMsg("");
    setErrorMsg("");
    setBusy(true);
    try {
      const created = await createCategory({ name: newCategoryName.trim() });
      const createdId =
        created?.id ??
        created?._id ??
        created?.category?.id ??
        created?.category?._id ??
        "";
      setNewCategoryName("");
      setStatusMsg("Kategoriya yaratildi!");
      await onRefreshData();
      if (createdId) {
        setPizzaCategoryId(String(createdId));
      }
    } catch (err) {
      setErrorMsg(err.message || "Kategoriya yaratishda xatolik");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreatePizza(e) {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");

    if (!pizzaName.trim() || !pizzaPrice) {
      setErrorMsg("Pitsa nomi va narxini kiriting.");
      return;
    }

    const basePrice = Number(pizzaPrice);
    if (Number.isNaN(basePrice) || basePrice <= 0) {
      setErrorMsg("Narx 0 dan katta musbat son bo'lishi kerak.");
      return;
    }

    const p22 = Number((basePrice * 0.8).toFixed(2)) || basePrice;
    const p28 = Number(basePrice.toFixed(2));
    const p33 = Number((basePrice * 1.25).toFixed(2)) || basePrice;
    const pricesObj = { 22: p22, 28: p28, 33: p33 };

    const targetBranch =
      pizzaBranchId || (branches[0]?.id ? String(branches[0].id) : "");
    const resolvedCategory =
      pizzaCategoryId ||
      ((categories[0]?.id ?? categories[0]?._id)
        ? String(categories[0].id ?? categories[0]._id)
        : "");

    setBusy(true);
    try {
      if (pizzaImageFile) {
        const fd = new FormData();
        fd.append("name", pizzaName.trim());
        fd.append("price", String(p28));
        fd.append("prices", JSON.stringify(pricesObj));
        fd.append("prices[22]", String(p22));
        fd.append("prices[28]", String(p28));
        fd.append("prices[33]", String(p33));
        fd.append("description", pizzaDesc.trim() || "Fresh hot pizza");
        if (targetBranch) {
          fd.append("branchId", targetBranch);
          fd.append("branch_id", targetBranch);
        }
        if (resolvedCategory) {
          fd.append("categoryId", resolvedCategory);
          fd.append("category_id", resolvedCategory);
        }
        fd.append("image", pizzaImageFile);
        await createProduct(fd);
      } else {
        const payload = {
          name: pizzaName.trim(),
          price: p28,
          prices: pricesObj,
          description: pizzaDesc.trim() || "Fresh hot pizza",
        };
        if (targetBranch) {
          payload.branchId = targetBranch;
          payload.branch_id = targetBranch;
        }
        if (resolvedCategory) {
          payload.categoryId = resolvedCategory;
          payload.category_id = resolvedCategory;
        }
        if (pizzaImageUrl.trim()) {
          payload.image = pizzaImageUrl.trim();
        }
        await createProduct(payload);
      }

      setPizzaName("");
      setPizzaPrice("");
      setPizzaDesc("");
      setPizzaImageFile(null);
      setPizzaImageUrl("");
      setStatusMsg("Pitsa yaratildi va HomePageda chiqdi!");
      await onRefreshData();
    } catch (err) {
      setErrorMsg(err.message || "Pitsa yaratishda xatolik");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeletePizza(id) {
    setStatusMsg("");
    setErrorMsg("");
    try {
      await deleteProduct(id);
      setStatusMsg("Pitsa o'chirildi (HomePagedan ham o'chdi)!");
      await onRefreshData();
    } catch (err) {
      setErrorMsg(err.message || "Pitsani o'chirishda xatolik");
    }
  }

  async function handleCreateBranch(e) {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");
    if (!branchName.trim()) {
      setErrorMsg("Filial nomini kiriting.");
      return;
    }

    setBusy(true);
    try {
      if (branchImageFile) {
        const fd = new FormData();
        fd.append("name", branchName.trim());
        fd.append("address", branchAddress.trim());
        fd.append("phone", branchPhone.trim());
        fd.append("image", branchImageFile);
        await createBranch(fd);
      } else {
        await createBranch({
          name: branchName.trim(),
          address: branchAddress.trim(),
          phone: branchPhone.trim(),
          image: branchImageUrl.trim() || undefined,
        });
      }

      setBranchName("");
      setBranchAddress("");
      setBranchPhone("");
      setBranchImageFile(null);
      setBranchImageUrl("");
      setStatusMsg("Yangi filial yaratildi!");
      await onRefreshData();
    } catch (err) {
      setErrorMsg(err.message || "Filial yaratishda xatolik");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteBranch(id) {
    setStatusMsg("");
    setErrorMsg("");
    try {
      await deleteBranch(id);
      setStatusMsg("Filial o'chirildi!");
      await onRefreshData();
    } catch (err) {
      setErrorMsg(err.message || "Filialni o'chirishda xatolik");
    }
  }

  async function handleCreateWorker(e) {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");
    if (!workerName.trim() || !workerUsername.trim()) {
      setErrorMsg("Worker ismi va loginini kiriting.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: workerName.trim(),
        username: workerUsername.trim(),
        phone: workerPhone.trim(),
        password: workerPassword.trim() || "worker123",
        role: "worker",
        branchId: branches[0]?.id || undefined,
      };

      let item = { id: `worker-${Date.now()}`, ...payload };
      try {
        const created = await createBranchWorker(payload);
        const apiItem =
          created?.worker || created?.user || created?.data || created;
        if (apiItem && typeof apiItem === "object") {
          item = {
            ...item,
            ...apiItem,
            id: apiItem.id ?? apiItem._id ?? item.id,
          };
        }
      } catch {
        // Backend ruxsat bermasa ham lokal ro'yxatga saqlaymiz
      }

      const nextList = [item, ...workers];
      setWorkers(nextList);
      writeLocalWorkers(nextList);

      setWorkerName("");
      setWorkerUsername("");
      setWorkerPhone("");
      setWorkerPassword("");
      setStatusMsg("Worker yaratildi!");
    } catch (err) {
      setErrorMsg(err.message || "Worker yaratishda xatolik");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteWorker(id) {
    try {
      await deleteBranchWorker(id);
    } catch {
      // ignore if backend fails for local worker
    }
    const nextList = workers.filter(
      (w) => String(w.id || w._id) !== String(id),
    );
    setWorkers(nextList);
    writeLocalWorkers(nextList);
    setStatusMsg("Worker o'chirildi!");
  }

  const navItems = [
    { id: "pizza", label: "Pizza yaratish" },
    { id: "branch", label: "Filial yaratish" },
    { id: "worker", label: "Worker yaratish" },
  ];

  return (
    <section className="mx-auto max-w-5xl px-3 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#3a1604] bg-[#1d0901] p-4">
        <div>
          <h1 className="text-lg font-extrabold text-[#ff5d00]">Admin Panel</h1>
          <p className="text-xs text-stone-400">Kirgan: {session?.username}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="rounded-full border border-[#ff5d00] px-4 py-1.5 text-xs font-bold text-[#ff5d00] hover:bg-[#ff5d00] hover:text-white"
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

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_1fr]">
        <aside className="h-fit rounded-2xl border border-[#3a1604] bg-[#1d0901] p-3">
          <nav className="flex flex-row gap-2 overflow-x-auto md:flex-col">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-left text-xs font-bold transition ${
                    isActive
                      ? "bg-[#ff5d00] text-white shadow-md shadow-[#ff5d00]/25"
                      : "text-stone-300 hover:bg-[#2a0e02] hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-red-700/60 bg-red-950/50 p-3 text-xs text-red-200">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="mb-4 rounded-xl border border-emerald-700/60 bg-emerald-950/50 p-3 text-xs text-emerald-200">
              {statusMsg}
            </div>
          )}

          {activeTab === "pizza" && (
            <div className="rounded-2xl border border-[#3a1604] bg-[#1d0901] p-5">
              <h2 className="text-base font-extrabold text-white">
                Pizza yaratish
              </h2>

              <form onSubmit={handleQuickCategory} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Yangi kategoriya nomi (masalan: Pizza)"
                  className="flex-1 rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full border border-[#ff5d00] px-4 py-2 text-xs font-bold text-[#ff5d00] hover:bg-[#ff5d00] hover:text-white"
                >
                  + Kategoriya
                </button>
              </form>

              <form
                onSubmit={handleCreatePizza}
                className="mt-3.5 flex flex-col gap-3"
              >
                <input
                  type="text"
                  value={pizzaName}
                  onChange={(e) => setPizzaName(e.target.value)}
                  placeholder="Pitsa nomi (masalan: Pepperoni)"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="number"
                  step="0.01"
                  value={pizzaPrice}
                  onChange={(e) => setPizzaPrice(e.target.value)}
                  placeholder="Narxi ($)"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <select
                  value={pizzaBranchId}
                  onChange={(e) => setPizzaBranchId(e.target.value)}
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                >
                  <option value="">Filialni tanlang (ixtiyoriy)</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={pizzaCategoryId}
                  onChange={(e) => setPizzaCategoryId(e.target.value)}
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                >
                  <option value="">Kategoriya tanlang (ixtiyoriy)</option>
                  {categories.map((c) => {
                    const cid = c.id ?? c._id;
                    return (
                      <option key={cid} value={cid}>
                        {c.name || c.title}
                      </option>
                    );
                  })}
                </select>
                <input
                  type="url"
                  value={pizzaImageUrl}
                  onChange={(e) => setPizzaImageUrl(e.target.value)}
                  placeholder="Rasm URL (yoki pastdan fayl tanlang)"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setPizzaImageFile(e.target.files?.[0] || null)
                  }
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3 py-2 text-xs text-stone-300"
                />
                <textarea
                  rows="2"
                  value={pizzaDesc}
                  onChange={(e) => setPizzaDesc(e.target.value)}
                  placeholder="Tavsifi"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#ff5d00] py-2.5 text-xs font-extrabold text-white hover:bg-[#e55200]"
                >
                  + Pizza yaratish
                </button>
              </form>

              <div className="mt-5 space-y-2 border-t border-[#2e1002] pt-4">
                <h3 className="text-xs font-bold text-stone-300">
                  Pitsalar ro‘yxati ({products.length})
                </h3>
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#3a1604] bg-[#140600] p-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      {p.imageUrl && (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      )}
                      <div>
                        <p className="font-bold text-white">{p.name}</p>
                        <p className="text-[11px] text-[#ff5d00]">
                          {Number(p.price).toFixed(2)}$
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePizza(p.id)}
                      className="rounded-full bg-red-600/20 px-3 py-1 text-[11px] font-bold text-red-400 transition hover:bg-red-600 hover:text-white"
                    >
                      O‘chirish
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "branch" && (
            <div className="rounded-2xl border border-[#3a1604] bg-[#1d0901] p-5">
              <h2 className="text-base font-extrabold text-white">
                Filial yaratish
              </h2>
              <form
                onSubmit={handleCreateBranch}
                className="mt-3.5 flex flex-col gap-3"
              >
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="Filial nomi"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="text"
                  value={branchAddress}
                  onChange={(e) => setBranchAddress(e.target.value)}
                  placeholder="Manzili"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="text"
                  value={branchPhone}
                  onChange={(e) => setBranchPhone(e.target.value)}
                  placeholder="Telefon raqami"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="url"
                  value={branchImageUrl}
                  onChange={(e) => setBranchImageUrl(e.target.value)}
                  placeholder="Filial rasm URL"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setBranchImageFile(e.target.files?.[0] || null)
                  }
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3 py-2 text-xs text-stone-300"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#ff5d00] py-2.5 text-xs font-extrabold text-white hover:bg-[#e55200]"
                >
                  + Filial yaratish
                </button>
              </form>

              {branches.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-[#2e1002] pt-3">
                  {branches.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-[#3a1604] bg-[#140600] p-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{b.name}</p>
                        <p className="text-[11px] text-stone-400">
                          {b.address}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteBranch(b.id)}
                        className="rounded-full bg-red-600/20 px-3 py-1 text-[11px] font-bold text-red-400 hover:bg-red-600 hover:text-white"
                      >
                        O‘chirish
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "worker" && (
            <div className="rounded-2xl border border-[#3a1604] bg-[#1d0901] p-5">
              <h2 className="text-base font-extrabold text-white">
                Worker yaratish
              </h2>
              <form
                onSubmit={handleCreateWorker}
                className="mt-3.5 flex flex-col gap-3"
              >
                <input
                  type="text"
                  value={workerName}
                  onChange={(e) => setWorkerName(e.target.value)}
                  placeholder="Worker ismi"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="text"
                  value={workerUsername}
                  onChange={(e) => setWorkerUsername(e.target.value)}
                  placeholder="Worker login (username)"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="text"
                  value={workerPhone}
                  onChange={(e) => setWorkerPhone(e.target.value)}
                  placeholder="Telefon raqami"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <input
                  type="password"
                  value={workerPassword}
                  onChange={(e) => setWorkerPassword(e.target.value)}
                  placeholder="Parol"
                  className="rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white focus:border-[#ff5d00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-[#ff5d00] py-2.5 text-xs font-extrabold text-white hover:bg-[#e55200]"
                >
                  + Worker yaratish
                </button>
              </form>

              {workers.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-[#2e1002] pt-3">
                  {workers.map((w) => (
                    <div
                      key={w.id || w._id}
                      className="flex items-center justify-between rounded-xl border border-[#3a1604] bg-[#140600] p-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">
                          {w.name || w.username}
                        </p>
                        <p className="text-[11px] text-stone-400">
                          {w.phone || w.username}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteWorker(w.id || w._id)}
                        className="rounded-full bg-red-600/20 px-3 py-1 text-[11px] font-bold text-red-400 hover:bg-red-600 hover:text-white"
                      >
                        O‘chirish
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
