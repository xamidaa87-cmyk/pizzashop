import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomePage from './components/HomePage';
import CartDrawer from './components/CartDrawer';
import LoginPage from './page/LoginPage';
import AdminPage from './page/AdminPage';
import WorkerLayout from './layout/WorkerLayout';
import {
  createOrder,
  extractList,
  getAllBranches,
  getBranches,
  getCategories,
  getLogo,
  getProducts,
  getSavedSession,
  getSharedOrders,
  resolveImageUrl,
  saveSharedOrders,
  setSavedSession,
  setToken,
} from './config/request';

export default function App() {
  const [session, setSession] = useState(() => getSavedSession());
  // View faqat React state da saqlanadi — URL orqali /admin yoki /worker ga o'tib bo'lmaydi!
  const [view, setView] = useState(() => {
    const saved = getSavedSession();
    if (saved?.role === 'superadmin' || saved?.role === 'branch_admin') return 'admin';
    if (saved?.role === 'worker') return 'worker';
    return 'home';
  });

  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [logoUrl, setLogoUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cart, setCart] = useState([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // URL da /admin yoki /worker terilsa avtomatik asosiy sahifaga qaytariladi
  useEffect(() => {
    if (window.location.pathname !== '/') {
      window.history.replaceState(null, '', '/');
    }
  }, []);

  async function loadBackendData(currentSession = session) {
    setLoading(true);
    setError('');
    try {
      const isAdmin =
        currentSession?.role === 'superadmin' || currentSession?.role === 'branch_admin';

      const [brRes, catRes, prodRes, logoRes] = await Promise.allSettled([
        isAdmin ? getAllBranches().catch(() => getBranches()) : getBranches(),
        getCategories(),
        getProducts(''),
        getLogo(),
      ]);

      if (brRes.status === 'fulfilled') {
        const mappedBranches = extractList(brRes.value, ['branches', 'data', 'items']).map((b) => ({
          ...b,
          id: b.id ?? b._id,
          name: b.name || b.title || 'Filial',
          address: b.address || b.location || '',
          imageUrl: resolveImageUrl(b.image || b.imageUrl || b.img || b.photo || ''),
        }));
        setBranches(mappedBranches);
      } else {
        setError(brRes.reason?.message || 'Filiallarni backenddan olib bo‘lmadi');
      }

      if (catRes.status === 'fulfilled') {
        setCategories(extractList(catRes.value, ['categories', 'data', 'items']));
      }

      if (prodRes.status === 'fulfilled') {
        const mappedProducts = extractList(prodRes.value, ['products', 'data', 'items']).map((p) => {
          const catName =
            typeof p.category === 'object' && p.category !== null
              ? p.category.name || p.category.title || ''
              : p.category || p.categoryName || '';
          const bId =
            p.branchId ??
            p.branch_id ??
            (typeof p.branch === 'object' && p.branch !== null ? p.branch.id ?? p.branch._id : p.branch) ??
            '';

          return {
            ...p,
            id: p.id ?? p._id,
            name: p.name || p.title || 'Pizza',
            description: p.description || p.desc || '',
            price: Number(p.price || 0),
            categoryName: catName,
            branchId: String(bId || ''),
            imageUrl: resolveImageUrl(p.image || p.imageUrl || p.img || p.photo || ''),
          };
        });
        setProducts(mappedProducts);
      } else {
        setError(prodRes.reason?.message || 'Mahsulotlarni backenddan olib bo‘lmadi');
      }

      if (logoRes.status === 'fulfilled' && logoRes.value) {
        const raw =
          typeof logoRes.value === 'string'
            ? logoRes.value
            : logoRes.value.url || logoRes.value.logo || logoRes.value.image || '';
        setLogoUrl(resolveImageUrl(raw));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBackendData();
  }, []);

  function handleLoginSuccess(newSession) {
    setSession(newSession);
    if (newSession.role === 'worker') {
      setView('worker');
    } else if (newSession.role === 'superadmin' || newSession.role === 'branch_admin') {
      setView('admin');
      loadBackendData(newSession);
    } else {
      setView('home');
    }
  }

  function handleLogout() {
    setToken('');
    setSavedSession(null);
    setSession(null);
    setView('home');
    loadBackendData(null);
  }

  function handleOrderNow(pizzaItem) {
    const cartKey = `${pizzaItem.id}-${pizzaItem.size}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.cartKey === cartKey);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { ...pizzaItem, cartKey, qty: 1 }];
    });
    setCartDrawerOpen(true);
  }

  function handleUpdateQty(cartKey, delta) {
    setCart((prev) =>
      prev
        .map((item) => (item.cartKey === cartKey ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }

  function handleRemoveItem(cartKey) {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }

  async function handleSubmitOrder(orderPayload) {
    let createdOrder = null;
    try {
      const res = await createOrder(orderPayload);
      createdOrder = res?.order || res?.data || res;
    } catch {
      // Backend mijoz tokenisiz POST /api/orders ni rad etsa ham buyurtma saqlanadi
    }

    const orderRecord = {
      id: createdOrder?.id || createdOrder?._id || Date.now(),
      customerName: orderPayload.customerName,
      phone: orderPayload.phone,
      address: orderPayload.address,
      items: orderPayload.items,
      totalAmount: orderPayload.totalAmount,
      status: createdOrder?.status || 'new',
      createdAt: new Date().toISOString(),
    };

    const existing = getSharedOrders();
    saveSharedOrders([orderRecord, ...existing]);
    setCart([]);
  }

  const totalCartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  // Worker layout (faqat worker login qilgan bo'lsa ko'rinadi)
  if (view === 'worker' && session?.role === 'worker') {
    return (
      <WorkerLayout
        session={session}
        onLogout={handleLogout}
        onGoHome={() => setView('home')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#180700] text-white">
      <Navbar
        logoUrl={logoUrl}
        cartCount={totalCartCount}
        onOpenCart={() => setCartDrawerOpen(true)}
        session={session}
        onGoLogin={() => setView('login')}
        onLogout={handleLogout}
        onNavigateHome={() => setView('home')}
        onOpenDashboard={() => {
          if (session?.role === 'worker') setView('worker');
          else if (session?.role === 'superadmin' || session?.role === 'branch_admin') setView('admin');
        }}
      />

      <CartDrawer
        isOpen={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onSubmitOrder={handleSubmitOrder}
        branches={branches}
        selectedBranchId={selectedBranchId}
      />

      {view === 'login' && (
        <LoginPage
          onSuccess={handleLoginSuccess}
          onBackHome={() => setView('home')}
        />
      )}

      {view === 'admin' && (session?.role === 'superadmin' || session?.role === 'branch_admin') && (
        <AdminPage
          session={session}
          branches={branches}
          categories={categories}
          products={products}
          onRefreshData={() => loadBackendData(session)}
          onLogout={handleLogout}
          onGoHome={() => setView('home')}
        />
      )}

      {view === 'home' && (
        <HomePage
          branches={branches}
          selectedBranchId={selectedBranchId}
          onSelectBranch={setSelectedBranchId}
          categories={categories}
          products={products}
          loading={loading}
          error={error}
          onOrderNow={handleOrderNow}
        />
      )}
    </div>
  );
}
