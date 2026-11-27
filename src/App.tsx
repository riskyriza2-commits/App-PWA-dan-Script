import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  Recycle,
  ReceiptText,
  User as UserIcon,
  CheckSquare,
} from 'lucide-react';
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
import { HistoryModal, RatingModal, ReceiptModal } from './components/SharedModals';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type TabKey = 'home' | 'akun';

export default function App() {
  const [db, setDb] = useState<EcotingDB>(() => loadDatabase());
  const [tab, setTab] = useState<TabKey>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const { isInstalled } = usePWAInstall();

  // Theme state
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
    'none' | 'cari' | 's1' | 's3' | 'tarik' | 'laporan' | 'panduan'
  >('none');
  const [pengepulModal, setPengepulModal] = useState<
    'none' | 'kelola' | 'buku' | 'verifikasi'
  >('none');
  const [verifyingOrderId, setVerifyingOrderId] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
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
    showToast('Diterima. Saldo pengumpul diperbarui');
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
    <div className="min-h-screen bg-[#f3f7f4] dark:bg-[#0c1510] text-[#12261a] dark:text-[#e8f3ec]">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] rounded-xl bg-[#06381a] text-white px-4 py-2.5 text-xs md:text-sm font-semibold shadow-xl border border-emerald-500/30"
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
          <header className="hidden md:block sticky top-0 z-30 bg-white/90 dark:bg-[#15211a]/90 backdrop-blur-md border-b border-[#e1e9e3] dark:border-[#243329]">
            <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
              {/* Zone 1: Brand Wordmark */}
              <button
                type="button"
                onClick={() => setTab('home')}
                className="text-lg font-extrabold tracking-tight text-[#0f7a35] dark:text-[#6ee7a0] whitespace-nowrap shrink-0"
              >
                ECO-TING
              </button>

              {/* Zone 2: 4 Single-line Nav Links */}
              <nav className="flex items-center gap-6 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => setTab('home')}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    tab === 'home'
                      ? 'border-[#0f7a35] text-[#0f7a35] dark:text-[#6ee7a0]'
                      : 'border-transparent text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white'
                  }`}
                >
                  Beranda
                </button>
                <button
                  type="button"
                  onClick={handlePrimaryNavAction}
                  className="py-1 border-b-2 border-transparent text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {currentUser.role === 'pengumpul' ? 'Setor' : 'Verifikasi'}
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="py-1 border-b-2 border-transparent text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Riwayat
                </button>
                <button
                  type="button"
                  onClick={() => setTab('akun')}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    tab === 'akun'
                      ? 'border-[#0f7a35] text-[#0f7a35] dark:text-[#6ee7a0]'
                      : 'border-transparent text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white'
                  }`}
                >
                  Akun
                </button>
              </nav>

              {/* Zone 3: 1 Primary CTA */}
              <div className="shrink-0">
                {!isInstalled ? (
                  <PWAInstallButton variant="primary" onInstalledToast={showToast} />
                ) : (
                  <button
                    type="button"
                    onClick={handlePrimaryNavAction}
                    className="min-h-[40px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                  >
                    {currentUser.role === 'pengumpul' ? 'Setor sampah' : 'Cek verifikasi'}
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Mobile Compact Top App Bar (48px) */}
          <header className="md:hidden sticky top-0 z-30 h-12 bg-white/90 dark:bg-[#15211a]/90 backdrop-blur-md border-b border-[#e1e9e3] dark:border-[#243329] px-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setTab('home')}
              className="text-base font-extrabold tracking-tight text-[#0f7a35] dark:text-[#6ee7a0] whitespace-nowrap"
            >
              ECO-TING
            </button>
            <PWAInstallButton variant="compact" onInstalledToast={showToast} />
          </header>

          {/* Main Content Container */}
          <main className="max-w-6xl mx-auto px-4 md:px-6 pt-5 pb-24 md:py-8">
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

          {/* Mobile Fixed Bottom Navigation Bar */}
          <nav
            aria-label="Navigasi utama"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#15211a]/95 backdrop-blur-md border-t border-[#e1e9e3] dark:border-[#243329] grid grid-cols-4 h-[60px] pb-safe"
          >
            <button
              type="button"
              onClick={() => setTab('home')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                tab === 'home'
                  ? 'text-[#0f7a35] dark:text-[#6ee7a0]'
                  : 'text-[#5f7367] dark:text-[#93a89b]'
              }`}
            >
              <Home className="w-5 h-5" />
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={handlePrimaryNavAction}
              className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#5f7367] dark:text-[#93a89b] hover:text-[#0f7a35]"
            >
              {currentUser.role === 'pengumpul' ? (
                <Recycle className="w-5 h-5" />
              ) : (
                <CheckSquare className="w-5 h-5" />
              )}
              <span>{currentUser.role === 'pengumpul' ? 'Setor' : 'Verifikasi'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#5f7367] dark:text-[#93a89b] hover:text-[#0f7a35]"
            >
              <ReceiptText className="w-5 h-5" />
              <span>Riwayat</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('akun')}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                tab === 'akun'
                  ? 'text-[#0f7a35] dark:text-[#6ee7a0]'
                  : 'text-[#5f7367] dark:text-[#93a89b]'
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
