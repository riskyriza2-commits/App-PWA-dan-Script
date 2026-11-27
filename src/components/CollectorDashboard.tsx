import React, { useMemo, useState } from 'react';
import {
  Recycle,
  Wallet,
  ReceiptText,
  BarChart3,
  BookOpen,
  MapPin,
  Star,
  ArrowLeft,
  CheckCircle2,
  Truck,
  Footprints,
  Sparkles,
} from 'lucide-react';
import type { DepositMethod, Order, SortOrder, User } from '../types/ecoting';
import {
  PICKUP_FEE,
  WASTE_CATEGORIES,
  formatRupiah,
  getAcceptedCategoryIds,
  getDisplayName,
  getPengepulRating,
  getUserOrders,
} from '../data/ecotingStore';
import { DrawerModal } from './DrawerModal';
import { OrderCard } from './OrderCard';
import { WasteIcon } from './WasteIcon';

interface CollectorDashboardProps {
  user: User;
  users: User[];
  orders: Order[];
  activeModal: 'none' | 'cari' | 's1' | 's3' | 'tarik' | 'laporan' | 'panduan';
  setActiveModal: (
    modal: 'none' | 'cari' | 's1' | 's3' | 'tarik' | 'laporan' | 'panduan',
  ) => void;
  onOpenHistory: () => void;
  onOpenReceipt: (orderId: number) => void;
  onOpenRate: (orderId: number) => void;
  onSubmitOrders: (newOrders: Order[]) => void;
  onWithdraw: (amount: number) => void;
  onToast: (msg: string) => void;
}

export const CollectorDashboard: React.FC<CollectorDashboardProps> = ({
  user,
  users,
  orders,
  activeModal,
  setActiveModal,
  onOpenHistory,
  onOpenReceipt,
  onOpenRate,
  onSubmitOrders,
  onWithdraw,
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
  const totalEarned = useMemo(
    () => doneOrders.reduce((acc, o) => acc + ((o.total || 0) - o.ongkir), 0),
    [doneOrders],
  );

  // Setor wizard state
  const [filterCat, setFilterCat] = useState<number>(-1);
  const [sortOrder, setSortOrder] = useState<SortOrder>('jarak');
  const [selectedPengepulId, setSelectedPengepulId] = useState<string>('');
  const [weights, setWeights] = useState<Record<number, string>>({});
  const [method, setMethod] = useState<DepositMethod>('Antar sendiri');
  const [pickupAddress, setPickupAddress] = useState('');

  // Withdraw state
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [imgError, setImgError] = useState(false);

  const pengepulList = useMemo(() => {
    const all = users.filter((u) => u.role === 'pengepul');
    const filtered = all.filter(
      (p) => filterCat < 0 || (p.harga && p.harga[filterCat] > 0),
    );
    const activeSort = filterCat < 0 && sortOrder === 'harga' ? 'jarak' : sortOrder;

    return [...filtered].sort((a, b) => {
      if (activeSort === 'harga' && filterCat >= 0) {
        return (b.harga?.[filterCat] || 0) - (a.harga?.[filterCat] || 0);
      }
      if (activeSort === 'rating') {
        return (
          getPengepulRating(b, orders).avg - getPengepulRating(a, orders).avg
        );
      }
      return (a.jarak ?? 99) - (b.jarak ?? 99);
    });
  }, [users, orders, filterCat, sortOrder]);

  const selectedPengepul = useMemo(
    () => users.find((u) => u.id === selectedPengepulId) || null,
    [users, selectedPengepulId],
  );

  const acceptedIds = useMemo(
    () => (selectedPengepul ? getAcceptedCategoryIds(selectedPengepul) : []),
    [selectedPengepul],
  );

  const selectedItems = useMemo(() => {
    if (!selectedPengepul) return [];
    return acceptedIds
      .map((catId) => {
        const kg = parseFloat(weights[catId] || '0');
        const price = selectedPengepul.harga?.[catId] || 0;
        return { catId, kg, price };
      })
      .filter((x) => x.kg > 0);
  }, [selectedPengepul, acceptedIds, weights]);

  const estimatedTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.kg * item.price, 0),
    [selectedItems],
  );

  const openSearchPengepul = () => {
    setFilterCat(-1);
    setSortOrder('jarak');
    setActiveModal('cari');
  };

  const handleChoosePengepul = (pengepul: User) => {
    if (!getAcceptedCategoryIds(pengepul).length) {
      onToast('Pengepul ini belum mengatur harga');
      return;
    }
    setSelectedPengepulId(pengepul.id);
    setWeights({});
    setMethod('Antar sendiri');
    setPickupAddress('');
    setActiveModal('s1');
  };

  const handleGoStep3 = () => {
    if (!selectedItems.length) {
      onToast('Isi berat minimal satu jenis sampah');
      return;
    }
    setActiveModal('s3');
  };

  const handleSubmitDeposit = () => {
    if (!selectedPengepul || !selectedItems.length) {
      onToast('Isi berat minimal satu jenis sampah');
      return;
    }
    if (method === 'Dijemput' && !pickupAddress.trim()) {
      onToast('Isi alamat penjemputan');
      return;
    }
    if (method === 'Dijemput' && user.saldo < PICKUP_FEE) {
      onToast('Saldo belum cukup untuk ongkir');
      return;
    }

    const now = Date.now();
    const today = new Date().toLocaleDateString('id-ID');
    const newOrders: Order[] = selectedItems.map((item, idx) => ({
      id: now + idx,
      by: user.id,
      to: selectedPengepul.id,
      jenis: WASTE_CATEGORIES[item.catId].name,
      jid: item.catId,
      berat: item.kg,
      hrg: item.price,
      est: item.kg * item.price,
      metode: method,
      alamat: method === 'Dijemput' ? pickupAddress.trim() : '',
      ongkir: idx === 0 && method === 'Dijemput' ? PICKUP_FEE : 0,
      status: 'Menunggu',
      tgl: today,
    }));

    onSubmitOrders(newOrders);
    setActiveModal('none');
    onToast(
      `Setoran diajukan (${selectedItems.length} jenis). Tunggu verifikasi pengepul`,
    );
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(withdrawAmount, 10);
    if (!user.rek) {
      onToast('Nomor rekening belum diisi di akun');
      return;
    }
    if (!(amount >= 10000)) {
      onToast('Minimal penarikan Rp10.000');
      return;
    }
    if (amount > user.saldo) {
      onToast('Saldo tidak cukup');
      return;
    }
    onWithdraw(amount);
    setWithdrawAmount('');
    setActiveModal('none');
  };

  // Report calculations
  const categoryBreakdown = useMemo(() => {
    return WASTE_CATEGORIES.map((cat) => {
      const catDone = doneOrders.filter((o) => o.jid === cat.id);
      return {
        id: cat.id,
        name: cat.name,
        kg: catDone.reduce((s, o) => s + (o.final || 0), 0),
        rp: catDone.reduce((s, o) => s + (o.total || 0), 0),
      };
    }).filter((x) => x.kg > 0);
  }, [doneOrders]);

  const maxCategoryKg = Math.max(
    1,
    ...categoryBreakdown.map((c) => c.kg),
  );

  const sortLabelMap: Record<SortOrder, string> = {
    jarak: 'Terdekat',
    rating: 'Rating tertinggi',
    harga: 'Harga tertinggi',
  };

  const activeSortKey: SortOrder =
    filterCat < 0 && sortOrder === 'harga' ? 'jarak' : sortOrder;

  return (
    <div className="space-y-6">
      {/* Top Hero Balance & Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#06381a] via-[#0f7a35] to-[#27b04f] text-white p-6 md:p-7 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-100">
                Halo, {user.nama}
              </p>
              <p className="text-xs text-emerald-100/80 mt-3">Saldo ECO-TING</p>
              <h1 className="font-mono-num text-3xl md:text-4xl font-extrabold tracking-tight mt-0.5">
                {formatRupiah(user.saldo)}
              </h1>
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
              onClick={openSearchPengepul}
              className="min-h-[44px] flex-1 sm:flex-initial rounded-xl bg-white text-[#0f7a35] hover:bg-emerald-50 px-5 py-2.5 text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Recycle className="w-4 h-4" />
              <span>Setor sampah</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWithdrawAmount('');
                setActiveModal('tarik');
              }}
              className="min-h-[44px] flex-1 sm:flex-initial rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 px-5 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Wallet className="w-4 h-4" />
              <span>Tarik saldo</span>
            </button>
          </div>
        </div>

        {/* Contribution summary */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#12261a] dark:text-[#e8f3ec]">
              Kontribusimu
            </h2>
            <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-0.5">
              Akumulasi sampah terpilah yang sudah terverifikasi
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 my-4">
            <div className="rounded-2xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3.5 text-center">
              <p className="font-mono-num text-xl font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {totalKg.toFixed(1)}
              </p>
              <p className="text-[11px] text-[#5f7367] dark:text-[#93a89b] mt-1">
                kg tersetor
              </p>
            </div>
            <div className="rounded-2xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3.5 text-center">
              <p className="font-mono-num text-xl font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {doneOrders.length}
              </p>
              <p className="text-[11px] text-[#5f7367] dark:text-[#93a89b] mt-1">
                transaksi
              </p>
            </div>
            <div className="rounded-2xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3.5 text-center">
              <p className="font-mono-num text-lg font-extrabold text-[#0f7a35] dark:text-[#6ee7a0] truncate">
                {Math.round(totalEarned).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[#5f7367] dark:text-[#93a89b] mt-1">
                rupiah didapat
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveModal('panduan')}
            className="w-full min-h-[40px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#0f7a35] dark:text-[#6ee7a0]" />
            <span>Baca panduan memilah sampah</span>
          </button>
        </div>
      </section>

      {/* 4 Quick Services Grid */}
      <section>
        <h2 className="text-sm font-bold mb-3">Layanan utama</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={openSearchPengepul}
            className="min-h-[84px] rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] p-4 flex flex-col items-start justify-between text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0] flex items-center justify-center">
              <Recycle className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold mt-2">Setor sampah</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWithdrawAmount('');
              setActiveModal('tarik');
            }}
            className="min-h-[84px] rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] p-4 flex flex-col items-start justify-between text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0] flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold mt-2">Tarik saldo</span>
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

          <button
            type="button"
            onClick={() => setActiveModal('laporan')}
            className="min-h-[84px] rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] hover:border-[#0f7a35] p-4 flex flex-col items-start justify-between text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold mt-2">Laporan</span>
          </button>
        </div>
      </section>

      {/* Campaign + Waiting Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rounded-2xl overflow-hidden bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] flex flex-col">
          <div className="aspect-[16/9] bg-[#06381a] relative overflow-hidden">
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
                <Sparkles className="w-8 h-8" />
              </div>
            )}
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-base">Dukung Net Zero Waste</h3>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-1 leading-relaxed">
                Setiap setoran membuat sampah Tembalang lebih terpilah dan bernilai ekonomi bagi komunitas sekitar.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#e1e9e3] dark:border-[#243329] flex items-center justify-between text-xs text-[#5f7367] dark:text-[#93a89b]">
              <span>Ongkir jemput tetap</span>
              <span className="font-mono-num font-semibold text-[#12261a] dark:text-[#e8f3ec]">
                {formatRupiah(PICKUP_FEE)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Menunggu verifikasi</h2>
            {myOrders.length > 0 && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="text-xs font-semibold text-[#0f7a35] dark:text-[#6ee7a0] hover:underline"
              >
                Lihat semua riwayat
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
                  isCollectorView
                  onOpenReceipt={onOpenReceipt}
                  onOpenRate={onOpenRate}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] p-8 text-center">
              <p className="font-semibold text-sm">Tidak ada setoran yang menunggu</p>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-1">
                Ajukan setoran sampah ke pengepul terdekat untuk mulai menambah saldo.
              </p>
              <button
                type="button"
                onClick={openSearchPengepul}
                className="mt-4 min-h-[40px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white px-4 py-2 text-xs font-bold transition-colors"
              >
                Cari pengepul sekarang
              </button>
            </div>
          )}
        </div>
      </section>

      {/* STEP 1: Cari Pengepul */}
      <DrawerModal
        open={activeModal === 'cari'}
        onClose={() => setActiveModal('none')}
        title="Cari pengepul"
        subtitle="Langkah 1 dari 3 · Pilih pengepul. Bandingkan harga, jarak, dan rating."
      >
        <div className="space-y-4">
          {/* Category Filter Tabs */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFilterCat(-1);
                if (sortOrder === 'harga') setSortOrder('jarak');
              }}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterCat < 0
                  ? 'bg-[#0f7a35] text-white'
                  : 'bg-[#f3f7f4] dark:bg-[#0c1510] text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white'
              }`}
            >
              Semua
            </button>
            {WASTE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setFilterCat(cat.id);
                  setSortOrder('harga');
                }}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  filterCat === cat.id
                    ? 'bg-[#0f7a35] text-white'
                    : 'bg-[#f3f7f4] dark:bg-[#0c1510] text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white'
                }`}
              >
                <WasteIcon categoryId={cat.id} className="w-3.5 h-3.5" />
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          {/* Sort Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#5f7367] dark:text-[#93a89b]">Urutkan:</span>
            <button
              type="button"
              onClick={() => setSortOrder('jarak')}
              className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold border transition-colors ${
                activeSortKey === 'jarak'
                  ? 'border-[#0f7a35] bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0]'
                  : 'border-[#e1e9e3] dark:border-[#243329]'
              }`}
            >
              Terdekat
            </button>
            <button
              type="button"
              onClick={() => setSortOrder('rating')}
              className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold border transition-colors ${
                activeSortKey === 'rating'
                  ? 'border-[#0f7a35] bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0]'
                  : 'border-[#e1e9e3] dark:border-[#243329]'
              }`}
            >
              Rating
            </button>
            {filterCat >= 0 && (
              <button
                type="button"
                onClick={() => setSortOrder('harga')}
                className={`min-h-[34px] rounded-lg px-3 py-1 font-semibold border transition-colors ${
                  activeSortKey === 'harga'
                    ? 'border-[#0f7a35] bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0]'
                    : 'border-[#e1e9e3] dark:border-[#243329]'
                }`}
              >
                Harga
              </button>
            )}
          </div>

          {/* Pengepul Cards */}
          <div className="space-y-3">
            {pengepulList.length > 0 ? (
              pengepulList.map((p, index) => {
                const rating = getPengepulRating(p, orders);
                const accIds = getAcceptedCategoryIds(p);
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm">{getDisplayName(p)}</h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5f7367] dark:text-[#93a89b] mt-1">
                          <span className="inline-flex items-center gap-1 font-medium text-[#12261a] dark:text-[#e8f3ec]">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                            <span className="font-mono-num">
                              {rating.count > 0
                                ? `${rating.avg.toFixed(1)} (${rating.count})`
                                : 'Baru'}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <MapPin className="w-3.5 h-3.5" />
                            {(p.jarak ?? 1.0).toFixed(1)} km · Tembalang
                          </span>
                        </div>
                      </div>
                      {index === 0 && pengepulList.length > 1 && (
                        <span className="text-xs font-bold text-[#0f7a35] dark:text-[#6ee7a0] shrink-0">
                          {sortLabelMap[activeSortKey]}
                        </span>
                      )}
                    </div>

                    {accIds.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                        {accIds.map((id) => (
                          <div
                            key={id}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                              filterCat === id
                                ? 'bg-[#e9f7ee] dark:bg-[#163322] text-[#0b5a28] dark:text-[#6ee7a0] font-semibold'
                                : 'bg-white dark:bg-[#15211a] text-[#5f7367] dark:text-[#93a89b]'
                            }`}
                          >
                            <span>{WASTE_CATEGORIES[id].name}</span>
                            <span className="font-mono-num font-semibold text-[#12261a] dark:text-[#e8f3ec]">
                              {formatRupiah(p.harga?.[id] || 0)}/kg
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">
                        Belum mengatur harga
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => handleChoosePengepul(p)}
                      className="w-full min-h-[42px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white text-xs font-bold transition-colors"
                    >
                      Setor ke sini
                    </button>
                  </div>
                );
              })
            ) : (
              <p className="py-8 text-center text-sm text-[#5f7367] dark:text-[#93a89b]">
                Belum ada pengepul yang menerima jenis ini.
              </p>
            )}
          </div>
        </div>
      </DrawerModal>

      {/* STEP 2: Data Sampah */}
      <DrawerModal
        open={activeModal === 's1'}
        onClose={() => setActiveModal('none')}
        title="Data sampah"
        subtitle={
          selectedPengepul
            ? `Langkah 2 dari 3 · Setor ke ${getDisplayName(selectedPengepul)}`
            : ''
        }
      >
        {selectedPengepul && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setActiveModal('cari')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f7a35] dark:text-[#6ee7a0] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ganti pengepul</span>
            </button>

            <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">
              Isi perkiraan berat (kg) hanya untuk jenis sampah yang ingin disetor.
            </p>

            <div className="space-y-2.5">
              {acceptedIds.map((catId) => {
                const cat = WASTE_CATEGORIES[catId];
                const price = selectedPengepul.harga?.[catId] || 0;
                return (
                  <div
                    key={catId}
                    className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-2 font-bold text-sm">
                        <WasteIcon categoryId={catId} className="w-4 h-4 text-[#0f7a35] dark:text-[#6ee7a0]" />
                        <span>{cat.name}</span>
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-[#5f7367] dark:text-[#93a89b]">
                        {formatRupiah(price)}/kg
                      </span>
                    </div>
                    <label
                      htmlFor={`weight-${catId}`}
                      className="block text-xs text-[#5f7367] dark:text-[#93a89b] mb-1"
                    >
                      Perkiraan berat (kg)
                    </label>
                    <input
                      id={`weight-${catId}`}
                      type="number"
                      min="0"
                      step="0.1"
                      placeholder="0.0"
                      value={weights[catId] || ''}
                      onChange={(e) =>
                        setWeights((prev) => ({ ...prev, [catId]: e.target.value }))
                      }
                      className="w-full min-h-[42px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-white dark:bg-[#15211a] px-3 py-2 text-sm font-mono-num focus:outline-2 focus:outline-[#0f7a35]"
                    />
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#e9f7ee] dark:bg-[#163322] border border-[#0f7a35]/20 p-4 flex items-center justify-between">
              <span className="text-sm font-semibold">Estimasi total</span>
              <span className="font-mono-num text-lg font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {formatRupiah(estimatedTotal)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoStep3}
              className="w-full min-h-[46px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white font-bold text-sm transition-colors"
            >
              Lanjut: metode penyetoran
            </button>
          </div>
        )}
      </DrawerModal>

      {/* STEP 3: Metode Penyetoran */}
      <DrawerModal
        open={activeModal === 's3'}
        onClose={() => setActiveModal('none')}
        title="Metode penyetoran"
        subtitle="Langkah 3 dari 3 · Antar sendiri atau dijemput"
      >
        {selectedPengepul && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">
                  {getDisplayName(selectedPengepul)}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModal('s1')}
                  className="text-xs font-semibold text-[#0f7a35] dark:text-[#6ee7a0] hover:underline"
                >
                  Ubah
                </button>
              </div>
              {selectedItems.map((item) => (
                <div
                  key={item.catId}
                  className="flex items-center justify-between text-xs text-[#5f7367] dark:text-[#93a89b]"
                >
                  <span>
                    {WASTE_CATEGORIES[item.catId].name} ·{' '}
                    <span className="font-mono-num">{item.kg} kg</span>
                  </span>
                  <span className="font-mono-num font-semibold text-[#12261a] dark:text-[#e8f3ec]">
                    {formatRupiah(item.kg * item.price)}
                  </span>
                </div>
              ))}
            </div>

            <div>
              <span className="block text-xs font-semibold mb-2">Cara setor</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod('Antar sendiri')}
                  className={`min-h-[46px] rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                    method === 'Antar sendiri'
                      ? 'border-[#0f7a35] bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0]'
                      : 'border-[#e1e9e3] dark:border-[#243329]'
                  }`}
                >
                  <Footprints className="w-4 h-4" />
                  <span>Antar sendiri</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('Dijemput')}
                  className={`min-h-[46px] rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                    method === 'Dijemput'
                      ? 'border-[#0f7a35] bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0]'
                      : 'border-[#e1e9e3] dark:border-[#243329]'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                  <span>Dijemput (+{formatRupiah(PICKUP_FEE)})</span>
                </button>
              </div>
            </div>

            {method === 'Dijemput' && (
              <div>
                <label htmlFor="pickup-addr" className="block text-xs font-semibold mb-1.5">
                  Alamat penjemputan
                </label>
                <input
                  id="pickup-addr"
                  type="text"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="Kos / gedung, Tembalang"
                  className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm focus:outline-2 focus:outline-[#0f7a35]"
                />
              </div>
            )}

            <div className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] p-4 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span>Estimasi hasil</span>
                <span className="font-mono-num font-bold">{formatRupiah(estimatedTotal)}</span>
              </div>
              {method === 'Dijemput' && (
                <div className="flex justify-between text-[#d6453d]">
                  <span>Ongkir jemput</span>
                  <span className="font-mono-num font-bold">-{formatRupiah(PICKUP_FEE)}</span>
                </div>
              )}
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b] pt-1">
                Nilai akhir mengikuti hasil timbang ulang pengepul.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSubmitDeposit}
              className="w-full min-h-[46px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white font-bold text-sm transition-colors"
            >
              Ajukan setoran
            </button>
          </div>
        )}
      </DrawerModal>

      {/* Tarik Saldo */}
      <DrawerModal
        open={activeModal === 'tarik'}
        onClose={() => setActiveModal('none')}
        title="Tarik saldo"
        subtitle={`Saldo tersedia: ${formatRupiah(user.saldo)}`}
        maxWidthClass="md:max-w-md"
      >
        <form onSubmit={handleWithdrawSubmit} className="space-y-4">
          <div className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-3.5">
            <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">Rekening tujuan</p>
            <p className="font-bold text-sm mt-0.5">
              {user.bank || '-'} · <span className="font-mono-num">{user.rek || 'belum diisi'}</span>
            </p>
          </div>

          <div>
            <label htmlFor="withdraw-nominal" className="block text-xs font-semibold mb-1.5">
              Nominal penarikan (Rp)
            </label>
            <input
              id="withdraw-nominal"
              type="number"
              min="10000"
              step="1000"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="Minimal Rp10.000"
              className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm font-mono-num focus:outline-2 focus:outline-[#0f7a35]"
            />
            <button
              type="button"
              onClick={() => setWithdrawAmount(String(Math.floor(user.saldo)))}
              className="mt-2 inline-flex items-center rounded-lg border border-[#e1e9e3] dark:border-[#243329] px-3 py-1.5 text-xs font-semibold hover:border-[#0f7a35] transition-colors"
            >
              Tarik semua ({formatRupiah(Math.floor(user.saldo))})
            </button>
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#0f7a35] hover:bg-[#0c652b] text-white font-bold text-sm transition-colors"
          >
            Tarik saldo
          </button>

          <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">
            Minimal Rp10.000. Ini simulasi tanpa transaksi uang asli.
          </p>
        </form>
      </DrawerModal>

      {/* Laporan Setoran */}
      <DrawerModal
        open={activeModal === 'laporan'}
        onClose={() => setActiveModal('none')}
        title="Laporan setoran"
        subtitle="Ringkasan setoran berdasarkan kategori sampah"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3 text-center">
              <p className="font-mono-num text-lg font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {totalKg.toFixed(1)}
              </p>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">kg</p>
            </div>
            <div className="rounded-xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3 text-center">
              <p className="font-mono-num text-lg font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {doneOrders.length}
              </p>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">selesai</p>
            </div>
            <div className="rounded-xl bg-[#f3f7f4] dark:bg-[#0c1510] p-3 text-center">
              <p className="font-mono-num text-lg font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
                {Math.round(totalEarned).toLocaleString('id-ID')}
              </p>
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">rp diterima</p>
            </div>
          </div>

          <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">
            Menunggu: <span className="font-mono-num font-semibold">{waitingOrders.length}</span> · Ditolak:{' '}
            <span className="font-mono-num font-semibold">
              {myOrders.filter((o) => o.status === 'Ditolak').length}
            </span>
          </p>

          <div>
            <h3 className="text-sm font-bold mb-2.5">Rincian per jenis</h3>
            {categoryBreakdown.length > 0 ? (
              <div className="space-y-2.5">
                {categoryBreakdown.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold inline-flex items-center gap-2">
                        <WasteIcon categoryId={item.id} className="w-4 h-4 text-[#0f7a35] dark:text-[#6ee7a0]" />
                        <span>{item.name}</span>
                      </span>
                      <span className="font-mono-num font-bold">{item.kg.toFixed(1)} kg</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#f3f7f4] dark:bg-[#0c1510] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#27b04f]"
                        style={{ width: `${(item.kg / maxCategoryKg) * 100}%` }}
                      />
                    </div>
                    <p className="font-mono-num text-xs text-[#5f7367] dark:text-[#93a89b]">
                      {formatRupiah(item.rp)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-[#5f7367] dark:text-[#93a89b]">
                Belum ada transaksi selesai.
              </p>
            )}
          </div>
        </div>
      </DrawerModal>

      {/* Panduan Memilah */}
      <DrawerModal
        open={activeModal === 'panduan'}
        onClose={() => setActiveModal('none')}
        title="Panduan memilah"
        subtitle="5 langkah agar setoran diterima dengan harga terbaik"
        maxWidthClass="md:max-w-md"
      >
        <div className="space-y-2.5">
          {[
            'Kosongkan dan bilas botol atau kaleng sebelum disimpan.',
            'Pisahkan plastik, kaca, kaleng, dan kertas agar tidak tercampur.',
            'Jaga kertas dan kardus tetap kering dan terlipat rapi.',
            'Timbang perkiraan berat, lalu ajukan setoran ke pengepul.',
            'Pengepul menimbang ulang saat verifikasi, saldo masuk otomatis.',
          ].map((step, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-3.5 flex items-start gap-3 text-sm"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0f7a35] dark:text-[#6ee7a0] shrink-0 mt-0.5" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </DrawerModal>
    </div>
  );
};
