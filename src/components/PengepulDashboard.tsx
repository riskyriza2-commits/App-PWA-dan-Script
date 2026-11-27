import React, { useEffect, useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  BookMarked,
  CheckSquare,
  ReceiptText,
  Star,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { LedgerAccountKey, LedgerEntry, Order, User } from '../types/ecoting';
import {
  WASTE_CATEGORIES,
  formatRupiah,
  getDisplayName,
  getOrderUnitPrice,
  getPengepulRating,
  getUserDisplayName,
  getUserOrders,
} from '../data/ecotingStore';
import { DrawerModal } from './DrawerModal';
import { OrderCard } from './OrderCard';
import { WasteIcon } from './WasteIcon';

interface PengepulDashboardProps {
  user: User;
  users: User[];
  orders: Order[];
  activeModal: 'none' | 'kelola' | 'buku' | 'verifikasi';
  setActiveModal: (modal: 'none' | 'kelola' | 'buku' | 'verifikasi') => void;
  verifyingOrderId: number | null;
  setVerifyingOrderId: (id: number | null) => void;
  onOpenHistory: () => void;
  onOpenReceipt: (orderId: number) => void;
  onSavePrices: (newPrices: number[]) => void;
  onApproveOrder: (orderId: number, finalWeight: number) => void;
  onRejectOrder: (orderId: number) => void;
  onToast: (msg: string) => void;
}

const LEDGER_ACCOUNTS: Record<
  LedgerAccountKey,
  { name: string; code: string; normal: 'D' | 'K' }
> = {
  Persediaan: { name: 'Persediaan Sampah', code: '1-101', normal: 'D' },
  Kas: { name: 'Kas', code: '1-100', normal: 'D' },
  Jemput: { name: 'Pendapatan Jasa Jemput', code: '4-101', normal: 'K' },
};

export const PengepulDashboard: React.FC<PengepulDashboardProps> = ({
  user,
  users,
  orders,
  activeModal,
  setActiveModal,
  verifyingOrderId,
  setVerifyingOrderId,
  onOpenHistory,
  onOpenReceipt,
  onSavePrices,
  onApproveOrder,
  onRejectOrder,
  onToast,
}) => {
  const myOrders = useMemo(() => getUserOrders(orders, user), [orders, user]);
  const waitingOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'Menunggu'),
    [myOrders],
  );
  const doneOrders = useMemo(
    () => myOrders.filter((o) => o.status === 'Selesai'),
    [myOrders],
  );
  const totalKg = useMemo(
    () => doneOrders.reduce((acc, o) => acc + (o.final || 0), 0),
    [doneOrders],
  );
  const rating = useMemo(() => getPengepulRating(user, orders), [user, orders]);

  // Kelola Sampah state
  const [enabledCats, setEnabledCats] = useState<boolean[]>([]);
  const [priceInputs, setPriceInputs] = useState<string[]>([]);

  useEffect(() => {
    if (activeModal === 'kelola') {
      const prices = user.harga || WASTE_CATEGORIES.map((c) => c.defaultPrice);
      setEnabledCats(WASTE_CATEGORIES.map((_, idx) => (prices[idx] || 0) > 0));
      setPriceInputs(
        WASTE_CATEGORIES.map((cat, idx) =>
          String((prices[idx] || 0) > 0 ? prices[idx] : cat.defaultPrice),
        ),
      );
    }
  }, [activeModal, user]);

  // Verifikasi individual order state
  const verifyingOrder = useMemo(
    () => orders.find((o) => o.id === verifyingOrderId) || null,
    [orders, verifyingOrderId],
  );
  const [weighedKg, setWeighedKg] = useState('');

  useEffect(() => {
    if (verifyingOrder) {
      setWeighedKg(String(verifyingOrder.berat));
    }
  }, [verifyingOrder]);

  // Ledger state
  const [ledgerTab, setLedgerTab] = useState<LedgerAccountKey>('Persediaan');
  const [imgError, setImgError] = useState(false);

  const ledgerData = useMemo(() => {
    const sortedDone = [...doneOrders].sort((a, b) => a.id - b.id);
    const entries: Record<LedgerAccountKey, LedgerEntry[]> = {
      Persediaan: [],
      Kas: [],
      Jemput: [],
    };

    sortedDone.forEach((o) => {
      const bukti = 'ET-' + String(o.id).slice(-6);
      const collectorName = getUserDisplayName(users, o.by);
      const total = o.total || 0;
      const finalWeight = o.final || o.berat;

      entries.Persediaan.push({
        t: o.tgl,
        b: bukti,
        k: `Beli ${o.jenis} ${finalWeight} kg dari ${collectorName}`,
        d: total,
        c: 0,
      });

      entries.Kas.push({
        t: o.tgl,
        b: bukti,
        k: `Bayar ${collectorName}`,
        d: 0,
        c: total - o.ongkir,
      });

      if (o.ongkir > 0) {
        entries.Jemput.push({
          t: o.tgl,
          b: bukti,
          k: `Ongkir jemput ${collectorName}`,
          d: 0,
          c: o.ongkir,
        });
      }
    });

    let allDebit = 0;
    let allCredit = 0;
    (Object.keys(entries) as LedgerAccountKey[]).forEach((key) => {
      entries[key].forEach((r) => {
        allDebit += r.d;
        allCredit += r.c;
      });
    });

    return { entries, allDebit, allCredit };
  }, [doneOrders, users]);

  const handleSaveKelola = () => {
    const updated: number[] = [];
    let activeCount = 0;
    for (let i = 0; i < WASTE_CATEGORIES.length; i++) {
      const on = enabledCats[i];
      const val = parseInt(priceInputs[i] || '0', 10);
      if (on && !(val > 0)) {
        onToast(`Isi harga untuk ${WASTE_CATEGORIES[i].name}`);
        return;
      }
      updated.push(on ? val : 0);
      if (on) activeCount++;
    }
    onSavePrices(updated);
    setActiveModal('none');
    onToast(
      activeCount
        ? `${activeCount} jenis sampah aktif. Harga disimpan`
        : 'Semua jenis dinonaktifkan',
    );
  };

  const handleApprove = () => {
    if (!verifyingOrder) return;
    const weight = parseFloat(weighedKg);
    if (!(weight > 0)) {
      onToast('Isi berat hasil timbang');
      return;
    }
    onApproveOrder(verifyingOrder.id, weight);
    setVerifyingOrderId(null);
  };

  const handleReject = () => {
    if (!verifyingOrder) return;
    onRejectOrder(verifyingOrder.id);
    setVerifyingOrderId(null);
  };

  const currentAccount = LEDGER_ACCOUNTS[ledgerTab];
  const currentRows = ledgerData.entries[ledgerTab];
  let runningBalance = 0;
  let sumDebit = 0;
  let sumCredit = 0;
  const computedRows = currentRows.map((row) => {
    sumDebit += row.d;
    sumCredit += row.c;
    runningBalance =
      currentAccount.normal === 'D'
        ? runningBalance + row.d - row.c
        : runningBalance + row.c - row.d;
    return { ...row, balance: runningBalance };
  });

  const isBalanced = Math.abs(ledgerData.allDebit - ledgerData.allCredit) < 1;

  return (
    <div className="space-y-6">
      {/* Top Pengepul Hero & Metrics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#06381a] via-[#0f7a35] to-[#27b04f] text-white p-6 md:p-7 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-100 inline-flex items-center gap-2">
                <span>Dashboard pengepul</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                  <span className="font-mono-num">
                    {rating.count > 0
                      ? `${rating.avg.toFixed(1)} (${rating.count})`
                      : 'Baru'}
                  </span>
                </span>
              </p>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-1.5">
                {getDisplayName(user)}
              </h1>
              <p className="text-xs text-emerald-50/85 mt-1">
                Pemilik: {user.nama} · Tembalang
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs p-1 flex items-center justify-center shrink-0">
              <img
                src="/ecoting-logo.png"
                alt="ECO-TING"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => setActiveModal('verifikasi')}
              className="min-h-[44px] flex-1 sm:flex-initial rounded-xl bg-white text-[#0f7a35] hover:bg-emerald-50 px-5 py-2.5 text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Verifikasi ({waitingOrders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('buku')}
              className="min-h-[44px] flex-1 sm:flex-initial rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 px-5 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <BookMarked className="w-4 h-4" />
              <span>Buku besar</span>
            </button>
          </div>
        </div>

        {/* Metrics Card */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold">Ringkasan operasional</h2>
            <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-0.5">
              Status setoran masuk dan total pembelian
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 my-4">
            <div className="rounded-2xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3.5 text-center">
              <p className="font-mono-num text-xl font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {waitingOrders.length}
              </p>
              <p className="text-[11px] text-[#5f7367] dark:text-[#93a89b] mt-1">
                menunggu
              </p>
            </div>
            <div className="rounded-2xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3.5 text-center">
              <p className="font-mono-num text-xl font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {totalKg.toFixed(1)}
              </p>
              <p className="text-[11px] text-[#5f7367] dark:text-[#93a89b] mt-1">
                kg masuk
              </p>
            </div>
            <div className="rounded-2xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3.5 text-center">
              <p className="font-mono-num text-xl font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {doneOrders.length}
              </p>
              <p className="text-[11px] text-[#5f7367] dark:text-[#93a89b] mt-1">
                selesai
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveModal('kelola')}
            className="w-full min-h-[40px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0f7a35] dark:text-[#6ee7a0]" />
            <span>Atur jenis &amp; harga beli sampah</span>
          </button>
        </div>
      </section>

      {/* 4 Quick Menu Cards */}
      <section>
        <h2 className="text-sm font-bold mb-3">Menu pengepul</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setActiveModal('kelola')}
            className="min-h-[84px] rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] p-4 flex flex-col items-start justify-between text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0] flex items-center justify-center">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold mt-2">Kelola sampah</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('buku')}
            className="min-h-[84px] rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] p-4 flex flex-col items-start justify-between text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0] flex items-center justify-center">
              <BookMarked className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold mt-2">Buku besar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('verifikasi')}
            className="min-h-[84px] rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] p-4 flex flex-col items-start justify-between text-left transition-colors relative"
          >
            <div className="w-full flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0] flex items-center justify-center">
                <CheckSquare className="w-5 h-5" />
              </div>
              {waitingOrders.length > 0 && (
                <span className="font-mono-num min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#d6453d] text-white text-xs font-extrabold flex items-center justify-center">
                  {waitingOrders.length}
                </span>
              )}
            </div>
            <span className="text-sm font-bold mt-2">Verifikasi</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="min-h-[84px] rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] p-4 flex flex-col items-start justify-between text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0] flex items-center justify-center">
              <ReceiptText className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold mt-2">Riwayat</span>
          </button>
        </div>
      </section>

      {/* Bottom Split: Campaign + Pending Verifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rounded-2xl overflow-hidden bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] flex flex-col">
          <div className="aspect-[16/9] bg-[#06381a] overflow-hidden">
            {!imgError ? (
              <img
                src="/src/assets/images/ecoting_campus_recycling_1795779488695.jpg"
                alt="Dukung Net Zero Waste Tembalang"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-emerald-200">
                <CheckCircle2 className="w-8 h-8" />
              </div>
            )}
          </div>
          <div className="p-5 flex-1">
            <h3 className="font-bold text-base">Dukung Net Zero Waste</h3>
            <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-1 leading-relaxed">
              Setiap pembelian membantu sampah Tembalang kembali ke daur ulang dan tercatat otomatis di buku besar digital.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Antrean verifikasi pembelian</h2>
            {doneOrders.length > 0 && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="text-xs font-semibold text-[#0f7a35] dark:text-[#6ee7a0] hover:underline"
              >
                Riwayat selesai
              </button>
            )}
          </div>

          {waitingOrders.length > 0 ? (
            <div className="space-y-3">
              {waitingOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  users={users}
                  isCollectorView={false}
                  onOpenReceipt={onOpenReceipt}
                  onOpenVerify={(id) => setVerifyingOrderId(id)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] p-8 text-center">
              <p className="font-semibold text-sm">Tidak ada pembelian yang perlu diverifikasi</p>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-1">
                Setoran baru dari pengumpul akan muncul di sini untuk ditimbang dan dibayar.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Modal: Kelola Sampah */}
      <DrawerModal
        open={activeModal === 'kelola'}
        onClose={() => setActiveModal('none')}
        title="Kelola sampah"
        subtitle="Aktifkan jenis sampah yang diterima dan tetapkan harga belinya per kg."
      >
        <div className="space-y-3">
          {WASTE_CATEGORIES.map((cat, idx) => {
            const isChecked = enabledCats[idx] ?? false;
            return (
              <div
                key={cat.id}
                className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-3.5 flex items-center justify-between gap-3"
              >
                <label className="flex items-center gap-3 cursor-pointer min-h-[40px]">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => {
                      const next = [...enabledCats];
                      next[idx] = e.target.checked;
                      setEnabledCats(next);
                    }}
                    className="w-5 h-5 accent-[#0f7a35] rounded"
                  />
                  <span className="inline-flex items-center gap-2 text-sm font-semibold">
                    <WasteIcon categoryId={cat.id} className="w-4 h-4 text-[#0f7a35] dark:text-[#6ee7a0]" />
                    <span>{cat.name}</span>
                  </span>
                </label>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min="1"
                    step="100"
                    disabled={!isChecked}
                    aria-label={`Harga ${cat.name} per kg`}
                    value={priceInputs[idx] || ''}
                    onChange={(e) => {
                      const next = [...priceInputs];
                      next[idx] = e.target.value;
                      setPriceInputs(next);
                    }}
                    className="w-24 min-h-[40px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-white dark:bg-[#15211a] px-2.5 py-1.5 text-sm font-mono-num disabled:opacity-45"
                  />
                  <span className="text-xs text-[#5f7367] dark:text-[#93a89b]">/kg</span>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleSaveKelola}
            className="w-full min-h-[46px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white font-bold text-sm transition-colors mt-2"
          >
            Simpan perubahan
          </button>
        </div>
      </DrawerModal>

      {/* Modal: Daftar Verifikasi */}
      <DrawerModal
        open={activeModal === 'verifikasi'}
        onClose={() => setActiveModal('none')}
        title="Verifikasi pembelian"
        subtitle="Timbang sampah yang masuk, lalu terima atau tolak."
      >
        <div className="space-y-3">
          {waitingOrders.length > 0 ? (
            waitingOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                users={users}
                isCollectorView={false}
                onOpenReceipt={onOpenReceipt}
                onOpenVerify={(id) => {
                  setActiveModal('none');
                  setVerifyingOrderId(id);
                }}
              />
            ))
          ) : (
            <p className="py-10 text-center text-sm text-[#5f7367] dark:text-[#93a89b]">
              Tidak ada pembelian yang perlu diverifikasi.
            </p>
          )}
        </div>
      </DrawerModal>

      {/* Modal: Form Timbang & Verifikasi 1 Order */}
      <DrawerModal
        open={!!verifyingOrder}
        onClose={() => setVerifyingOrderId(null)}
        title="Verifikasi sampah"
        subtitle="Masukkan berat hasil timbang aktual"
        maxWidthClass="md:max-w-md"
      >
        {verifyingOrder && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-4 space-y-1">
              <p className="font-bold text-sm">{verifyingOrder.jenis}</p>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">
                Dari {getUserDisplayName(users, verifyingOrder.by)} · {verifyingOrder.metode}
                {verifyingOrder.alamat ? ` · ${verifyingOrder.alamat}` : ''}
              </p>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b] font-mono-num">
                Perkiraan awal: {verifyingOrder.berat} kg
              </p>
            </div>

            <div>
              <label htmlFor="weighed-input" className="block text-xs font-semibold mb-1.5">
                Berat hasil timbang (kg)
              </label>
              <input
                id="weighed-input"
                type="number"
                step="0.1"
                min="0"
                value={weighedKg}
                onChange={(e) => setWeighedKg(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm font-mono-num focus:outline-2 focus:outline-[#0f7a35]"
              />
            </div>

            <div className="rounded-xl bg-[#e9f7ee] dark:bg-[#163322] border border-[#0f7a35]/20 p-4 flex items-center justify-between text-sm">
              <span className="font-semibold">Dibayar ke pengumpul</span>
              <span className="font-mono-num text-base font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {formatRupiah(
                  (parseFloat(weighedKg) || 0) * getOrderUnitPrice(verifyingOrder),
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleReject}
                className="min-h-[46px] rounded-xl bg-[#d6453d] hover:bg-[#b8352e] text-white font-bold text-sm transition-colors"
              >
                Tolak sampah
              </button>
              <button
                type="button"
                onClick={handleApprove}
                className="min-h-[46px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white font-bold text-sm transition-colors"
              >
                Terima &amp; bayar
              </button>
            </div>
          </div>
        )}
      </DrawerModal>

      {/* Modal: Buku Besar Digital */}
      <DrawerModal
        open={activeModal === 'buku'}
        onClose={() => setActiveModal('none')}
        title="Buku besar digital"
        subtitle={`${getDisplayName(user)} · dicatat otomatis dari transaksi yang selesai`}
        maxWidthClass="md:max-w-3xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#f3f7f4] dark:bg-[#0c1510]">
            {(Object.keys(LEDGER_ACCOUNTS) as LedgerAccountKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setLedgerTab(key)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  ledgerTab === key
                    ? 'bg-white dark:bg-[#15211a] text-[#0f7a35] dark:text-[#6ee7a0] shadow-xs'
                    : 'text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white'
                }`}
              >
                {LEDGER_ACCOUNTS[key].name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-sm">{currentAccount.name}</span>
            <span className="text-[#5f7367] dark:text-[#93a89b] font-mono-num">
              Kode {currentAccount.code} · saldo normal{' '}
              {currentAccount.normal === 'D' ? 'debit' : 'kredit'}
            </span>
          </div>

          {computedRows.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-[#e1e9e3] dark:border-[#243329]">
              <table className="w-full min-w-[540px] border-collapse text-xs">
                <thead className="bg-[#f3f7f4] dark:bg-[#0c1510] text-[#5f7367] dark:text-[#93a89b]">
                  <tr>
                    <th className="py-2.5 px-3 text-left font-bold">Tanggal</th>
                    <th className="py-2.5 px-3 text-left font-bold">Bukti</th>
                    <th className="py-2.5 px-3 text-left font-bold">Keterangan</th>
                    <th className="py-2.5 px-3 text-right font-bold">Debit</th>
                    <th className="py-2.5 px-3 text-right font-bold">Kredit</th>
                    <th className="py-2.5 px-3 text-right font-bold">Saldo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e1e9e3] dark:divide-[#243329]">
                  {computedRows.map((row, idx) => (
                    <tr key={`${row.b}-${idx}`}>
                      <td className="py-2.5 px-3 whitespace-nowrap">{row.t}</td>
                      <td className="py-2.5 px-3 font-mono-num whitespace-nowrap">{row.b}</td>
                      <td className="py-2.5 px-3">{row.k}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                        {row.d ? formatRupiah(row.d) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                        {row.c ? formatRupiah(row.c) : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold whitespace-nowrap">
                        {formatRupiah(row.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[#f3f7f4]/70 dark:bg-[#0c1510]/70 font-bold border-t border-[#e1e9e3] dark:border-[#243329]">
                  <tr>
                    <td colSpan={3} className="py-2.5 px-3">
                      Total
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                      {formatRupiah(sumDebit)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                      {formatRupiah(sumCredit)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num whitespace-nowrap">
                      {formatRupiah(runningBalance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[#5f7367] dark:text-[#93a89b]">
              Belum ada pencatatan. Transaksi yang sudah diterima akan masuk otomatis.
            </p>
          )}

          <div className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-4 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span>Total debit semua akun</span>
              <span className="font-mono-num font-bold">{formatRupiah(ledgerData.allDebit)}</span>
            </div>
            <div className="flex justify-between">
              <span>Total kredit semua akun</span>
              <span className="font-mono-num font-bold">{formatRupiah(ledgerData.allCredit)}</span>
            </div>
            <div className="pt-1.5 flex items-center gap-1.5 font-semibold">
              {isBalanced ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0f7a35] dark:text-[#6ee7a0]" />
                  <span className="text-[#0f7a35] dark:text-[#6ee7a0]">Seimbang</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-[#d6453d]" />
                  <span className="text-[#d6453d]">Tidak seimbang</span>
                </>
              )}
            </div>
          </div>
        </div>
      </DrawerModal>
    </div>
  );
};
