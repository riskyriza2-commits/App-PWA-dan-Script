import React from 'react';
import { Star, ArrowDownLeft } from 'lucide-react';
import type { Order, User, Withdrawal } from '../types/ecoting';
import {
  formatRupiah,
  getOrderUnitPrice,
  getUserDisplayName,
  getUserOrders,
} from '../data/ecotingStore';
import { DrawerModal } from './DrawerModal';
import { OrderCard } from './OrderCard';

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  users: User[];
  orders: Order[];
  withdrawals: Withdrawal[];
  onOpenReceipt: (orderId: number) => void;
  onOpenRate: (orderId: number) => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  open,
  onClose,
  user,
  users,
  orders,
  withdrawals,
  onOpenReceipt,
  onOpenRate,
}) => {
  const isCollector = user.role === 'pengumpul';
  const list = getUserOrders(orders, user).filter(
    (o) => isCollector || o.status === 'Selesai',
  );
  const myWithdrawals = withdrawals.filter((w) => w.u === user.id).slice().reverse();

  return (
    <DrawerModal
      open={open}
      onClose={onClose}
      title={isCollector ? 'Riwayat transaksi' : 'Riwayat pembelian'}
      subtitle={isCollector ? 'Seluruh setoran & penarikan saldo' : 'Pembelian yang sudah selesai'}
    >
      <div className="space-y-3">
        {list.length > 0 ? (
          list.map((o) => (
            <OrderCard
              key={o.id}
              order={o}
              users={users}
              isCollectorView={isCollector}
              onOpenReceipt={onOpenReceipt}
              onOpenRate={isCollector ? onOpenRate : undefined}
            />
          ))
        ) : (
          <div className="py-10 text-center text-sm text-[#5f7367] dark:text-[#93a89b]">
            {isCollector
              ? 'Belum ada transaksi setoran.'
              : 'Belum ada pembelian yang selesai.'}
          </div>
        )}

        {isCollector && myWithdrawals.length > 0 && (
          <div className="pt-4 border-t border-[#e1e9e3] dark:border-[#243329]">
            <h3 className="text-sm font-bold mb-2.5">Penarikan saldo</h3>
            <div className="space-y-2">
              {myWithdrawals.map((w, idx) => (
                <div
                  key={`${w.t}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4] dark:bg-[#0c1510] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 text-xs">
                    <ArrowDownLeft className="w-4 h-4 text-[#0f7a35] dark:text-[#6ee7a0]" />
                    <span className="font-medium">
                      {w.m} · {w.t}
                    </span>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-[#12261a] dark:text-[#e8f3ec]">
                    -{formatRupiah(w.n)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DrawerModal>
  );
};

interface ReceiptModalProps {
  order: Order | null;
  users: User[];
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  order,
  users,
  onClose,
}) => {
  if (!order) return null;
  const finalWeight = order.final ?? order.berat;
  const totalAmount = order.total ?? order.est;
  const unitPrice = finalWeight > 0 ? totalAmount / finalWeight : getOrderUnitPrice(order);
  const netReceived = totalAmount - order.ongkir;

  return (
    <DrawerModal
      open={!!order}
      onClose={onClose}
      title="Struk digital"
      subtitle={`Bukti transaksi #ET-${String(order.id).slice(-6)}`}
      maxWidthClass="md:max-w-md"
    >
      <div className="rounded-xl border border-dashed border-[#5f7367]/60 dark:border-[#93a89b]/40 bg-[#f3f7f4]/60 dark:bg-[#0c1510] p-4 space-y-2.5 text-sm">
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">No. Bukti</span>
          <span className="font-mono-num font-semibold">ET-{String(order.id).slice(-6)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">Tanggal</span>
          <span>{order.tgl}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">Pengumpul</span>
          <span className="font-medium">{getUserDisplayName(users, order.by)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">Pengepul</span>
          <span className="font-medium">{getUserDisplayName(users, order.to)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">Jenis sampah</span>
          <span className="font-medium">{order.jenis}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">Berat timbang</span>
          <span className="font-mono-num">{finalWeight} kg</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">Harga/kg</span>
          <span className="font-mono-num">{formatRupiah(unitPrice)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#5f7367] dark:text-[#93a89b]">Ongkir jemput</span>
          <span className="font-mono-num">-{formatRupiah(order.ongkir)}</span>
        </div>
        <div className="pt-2.5 border-t border-dashed border-[#5f7367]/50 flex justify-between items-center">
          <span className="font-bold">Diterima pengumpul</span>
          <span className="font-mono-num text-base font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
            {formatRupiah(netReceived)}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-4 w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4] dark:bg-[#0c1510] font-semibold text-sm hover:bg-[#e7efe9] dark:hover:bg-[#192820] transition-colors"
      >
        Tutup
      </button>
    </DrawerModal>
  );
};

interface RatingModalProps {
  order: Order | null;
  users: User[];
  onRate: (orderId: number, rating: number) => void;
  onClose: () => void;
}

export const RatingModal: React.FC<RatingModalProps> = ({
  order,
  users,
  onRate,
  onClose,
}) => {
  if (!order) return null;

  return (
    <DrawerModal
      open={!!order}
      onClose={onClose}
      title="Beri nilai pengepul"
      subtitle={`Bagaimana pelayanan dan timbangan dari ${getUserDisplayName(users, order.to)}?`}
      maxWidthClass="md:max-w-md"
    >
      <div className="grid grid-cols-5 gap-2 py-3">
        {[1, 2, 3, 4, 5].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onRate(order.id, num)}
            aria-label={`${num} bintang`}
            className="min-h-[56px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4] dark:bg-[#0c1510] hover:border-[#0f7a35] hover:bg-[#e9f7ee] dark:hover:bg-[#163322] flex flex-col items-center justify-center gap-1 transition-colors"
          >
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            <span className="font-mono-num text-xs font-bold">{num}</span>
          </button>
        ))}
      </div>
    </DrawerModal>
  );
};
