import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Home, User as UserIcon } from 'lucide-react';
import type { EcotingDB, Order, User } from './types/ecoting';
import {
  formatRupiah,
  getOrderUnitPrice,
  loadDatabase,
  saveDatabase,
  seedDatabase,
} from './data/ecotingStore';
import { usePWAInstall } from './hooks/usePWAInstall';
import { AuthView } from './components/AuthView';
import { CollectorDashboard } from './components/CollectorDashboard';
import { PengepulDashboard } from './components/PengepulDashboard';
import { AccountView } from './components/AccountView';
import {
  HistoryModal,
  OrderDetailModal,
  RatingModal,
  ReceiptModal,
} from './components/SharedModals';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type TabKey = 'home' | 'akun';

export default function App() {
  const [db, setDb] = useState<EcotingDB>(() => loadDatabase());
  const [tab, setTab] = useState<TabKey>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const { isInstalled } = usePWAInstall();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('ecoting_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('ecoting_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Modal states
  const [collectorModal, setCollectorModal] = useState<
    | 'none'
    | 'cari'
    | 'detailPengepul'
    | 's1'
    | 's3'
    | 'tarik'
    | 'laporan'
    | 'panduan'
  >('none');
  const [pengepulModal, setPengepulModal] = useState<
    'none' | 'kelola' | 'buku' | 'verifikasi'
  >('none');
  const [verifyingOrderId, setVerifyingOrderId] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [receiptOrderId, setReceiptOrderId] = useState<number | null>(null);
  const [ratingOrderId, setRatingOrderId] = useState<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const updateDb = useCallback((updater: (prev: EcotingDB) => EcotingDB) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next);
      return next;
    });
  }, []);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === db.session) || null,
    [db.users, db.session],
  );

  const receiptOrder = useMemo(
    () => db.orders.find((o) => o.id === receiptOrderId) || null,
    [db.orders, receiptOrderId],
  );

  const ratingOrder = useMemo(
    () => db.orders.find((o) => o.id === ratingOrderId) || null,
    [db.orders, ratingOrderId],
  );

  const handleLoginSuccess = (userId: string) => {
    updateDb((prev) => ({ ...prev, session: userId }));
    setTab('home');
  };

  const handleRegisterSuccess = (newUser: User) => {
    updateDb((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      session: newUser.id,
    }));
    setTab('home');
  };

  const handleLogout = () => {
    setCollectorModal('none');
    setPengepulModal('none');
    setHistoryOpen(false);
    setDetailOrder(null);
    setReceiptOrderId(null);
    setRatingOrderId(null);
    setVerifyingOrderId(null);
    updateDb((prev) => ({ ...prev, session: null }));
  };

  const handleResetDemo = () => {
    const fresh = seedDatabase();
    saveDatabase(fresh);
    setDb(fresh);
    setTab('home');
    showToast('Data demo berhasil direset');
  };

  const handleSubmitOrders = (newOrders: Order[]) => {
    updateDb((prev) => ({
      ...prev,
      orders: [...prev.orders, ...newOrders],
    }));
  };

  const handleWithdraw = (amount: number) => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, saldo: u.saldo - amount } : u,
      ),
      wd: [
        ...prev.wd,
        {
          u: currentUser.id,
          m: currentUser.bank,
          n: amount,
          t: new Date().toLocaleDateString('id-ID'),
        },
      ],
    }));
    showToast(`Penarikan ${formatRupiah(amount)} ke ${currentUser.bank} diproses`);
  };

  const handleRateOrder = (orderId: number, stars: number) => {
    updateDb((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, rate: stars } : o,
      ),
    }));
    setRatingOrderId(null);
    showToast('Terima kasih atas penilaianmu');
  };

  const handleSavePengepulPrices = (newPrices: number[]) => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, harga: newPrices } : u,
      ),
    }));
  };

  const handleApproveOrder = (orderId: number, finalWeight: number) => {
    const target = db.orders.find((o) => o.id === orderId);
    if (!target) return;
    const total = finalWeight * getOrderUnitPrice(target);
    const credit = total - target.ongkir;

    updateDb((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? { ...o, final: finalWeight, total, status: 'Selesai' }
          : o,
      ),
      users: prev.users.map((u) =>
        u.id === target.by ? { ...u, saldo: u.saldo + credit } : u,
      ),
    }));
    showToast('Pembayaran Berhasil');
  };

  const handleRejectOrder = (orderId: number) => {
    updateDb((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'Ditolak' } : o,
      ),
    }));
    showToast('Setoran ditolak');
  };

  const handlePrimaryNavAction = () => {
    setTab('home');
    if (currentUser?.role === 'pengumpul') {
      setCollectorModal('cari');
    } else {
      setPengepulModal('verifikasi');
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f9f4] dark:bg-[#0c1510] text-[#102916] dark:text-[#e8f3ec]">
      {/* Dark Pill Toast Notification matching Figma Screenshot 1 ("Pembayaran Berhasil") */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] rounded-full bg-[#111913] text-white px-5 py-2.5 text-xs md:text-sm font-bold shadow-xl"
        >
          {toastMsg}
        </div>
      )}

      {!currentUser ? (
        <AuthView
          users={db.users}
          onLoginSuccess={handleLoginSuccess}
          onRegisterSuccess={handleRegisterSuccess}
          onToast={showToast}
        />
      ) : (
        <>
          {/* Desktop 3-Zone Top Bar */}
          <header className="hidden md:block sticky top-0 z-30 bg-[#24c23b] dark:bg-[#126825] text-white shadow-xs">
            <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-8">
              <button
                type="button"
                onClick={() => setTab('home')}
                className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
              >
                ECO-TING
              </button>

              <nav className="flex items-center gap-6 text-sm font-bold">
                <button
                  type="button"
                  onClick={() => setTab('home')}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    tab === 'home'
                      ? 'border-white text-white'
                      : 'border-transparent text-white/80 hover:text-white'
                  }`}
                >
                  Beranda
                </button>
                <button
                  type="button"
                  onClick={handlePrimaryNavAction}
                  className="py-1 border-b-2 border-transparent text-white/80 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {currentUser.role === 'pengumpul' ? 'Setor' : 'Verifikasi'}
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="py-1 border-b-2 border-transparent text-white/80 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Riwayat
                </button>
                <button
                  type="button"
                  onClick={() => setTab('akun')}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    tab === 'akun'
                      ? 'border-white text-white'
                      : 'border-transparent text-white/80 hover:text-white'
                  }`}
                >
                  Akun
                </button>
              </nav>

              <div className="shrink-0">
                {!isInstalled ? (
                  <PWAInstallButton variant="compact" onInstalledToast={showToast} />
                ) : (
                  <button
                    type="button"
                    onClick={handlePrimaryNavAction}
                    className="min-h-[38px] rounded-full bg-white text-[#0f7a35] px-4 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
                  >
                    {currentUser.role === 'pengumpul' ? 'Setor sampah' : 'Verifikasi'}
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Mobile Compact Top App Bar (48px) matching Figma vivid green strip */}
          <header className="md:hidden sticky top-0 z-30 h-12 bg-[#24c23b] dark:bg-[#126825] text-white px-4 flex items-center justify-between gap-3 shadow-2xs">
            <button
              type="button"
              onClick={() => setTab('home')}
              className="text-base font-extrabold tracking-tight text-white whitespace-nowrap"
            >
              ECO-TING
            </button>
            <PWAInstallButton variant="compact" onInstalledToast={showToast} />
          </header>

          {/* Main Content */}
          <main className="max-w-5xl mx-auto px-3.5 md:px-6 pt-4 pb-24 md:py-7">
            {tab === 'akun' ? (
              <AccountView
                user={currentUser}
                theme={theme}
                onToggleTheme={() =>
                  setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
                }
                onResetDemo={handleResetDemo}
                onLogout={handleLogout}
                onToast={showToast}
              />
            ) : currentUser.role === 'pengumpul' ? (
              <CollectorDashboard
                user={currentUser}
                users={db.users}
                orders={db.orders}
                activeModal={collectorModal}
                setActiveModal={setCollectorModal}
                onOpenHistory={() => setHistoryOpen(true)}
                onOpenReceipt={(id) => setReceiptOrderId(id)}
                onOpenRate={(id) => setRatingOrderId(id)}
                onOpenDetail={(order) => setDetailOrder(order)}
                onSubmitOrders={handleSubmitOrders}
                onWithdraw={handleWithdraw}
                onToast={showToast}
              />
            ) : (
              <PengepulDashboard
                user={currentUser}
                users={db.users}
                orders={db.orders}
                activeModal={pengepulModal}
                setActiveModal={setPengepulModal}
                verifyingOrderId={verifyingOrderId}
                setVerifyingOrderId={setVerifyingOrderId}
                onOpenHistory={() => setHistoryOpen(true)}
                onOpenReceipt={(id) => setReceiptOrderId(id)}
                onSavePrices={handleSavePengepulPrices}
                onApproveOrder={handleApproveOrder}
                onRejectOrder={handleRejectOrder}
                onToast={showToast}
              />
            )}
          </main>

          {/* Mobile Vivid Green Fixed Bottom Navigation Bar matching Figma (Beranda left, Akun right) */}
          <nav
            aria-label="Navigasi utama"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#24c23b] dark:bg-[#126825] text-white flex items-center justify-between px-10 h-[58px] pb-safe shadow-[0_-2px_10px_rgba(0,0,0,0.08)]"
          >
            <button
              type="button"
              onClick={() => setTab('home')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-opacity ${
                tab === 'home' ? 'opacity-100' : 'opacity-75'
              }`}
            >
              <Home className="w-5 h-5" />
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('akun')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-opacity ${
                tab === 'akun' ? 'opacity-100' : 'opacity-75'
              }`}
            >
              <UserIcon className="w-5 h-5" />
              <span>Akun</span>
            </button>
          </nav>

          {/* Shared Modals */}
          <HistoryModal
            open={historyOpen}
            onClose={() => setHistoryOpen(false)}
            user={currentUser}
            users={db.users}
            orders={db.orders}
            withdrawals={db.wd}
            onOpenReceipt={(id) => {
              setHistoryOpen(false);
              setReceiptOrderId(id);
            }}
            onOpenRate={(id) => {
              setHistoryOpen(false);
              setRatingOrderId(id);
            }}
            onOpenDetail={(order) => {
              setHistoryOpen(false);
              setDetailOrder(order);
            }}
          />

          <OrderDetailModal
            order={detailOrder}
            users={db.users}
            onClose={() => setDetailOrder(null)}
            onOpenReceipt={(id) => setReceiptOrderId(id)}
          />

          <ReceiptModal
            order={receiptOrder}
            users={db.users}
            onClose={() => setReceiptOrderId(null)}
          />

          <RatingModal
            order={ratingOrder}
            users={db.users}
            onRate={handleRateOrder}
            onClose={() => setRatingOrderId(null)}
          />
        </>
      )}

      <OfflineIndicator />
    </div>
  );
}
