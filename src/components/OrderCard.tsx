import React from 'react';
import { CheckCircle2, Clock, XCircle, Star, Receipt, ClipboardCheck } from 'lucide-react';
import type { Order, User } from '../types/ecoting';
import { formatRupiah, getUserDisplayName } from '../data/ecotingStore';

interface OrderCardProps {
  order: Order;
  users: User[];
  isCollectorView: boolean;
  onOpenReceipt: (orderId: number) => void;
  onOpenRate?: (orderId: number) => void;
  onOpenVerify?: (orderId: number) => void;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  users,
  isCollectorView,
  onOpenReceipt,
  onOpenRate,
  onOpenVerify,
}) => {
  const counterpart = isCollectorView
    ? `Ke ${getUserDisplayName(users, order.to)}`
    : `Dari ${getUserDisplayName(users, order.by)}`;

  const renderStatus = () => {
    if (order.status === 'Selesai') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b5a28] dark:text-[#6ee7a0] shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Selesai</span>
        </span>
      );
    }
    if (order.status === 'Ditolak') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b91c1c] dark:text-[#fca5a5] shrink-0">
          <XCircle className="w-3.5 h-3.5" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 shrink-0">
        <Clock className="w-3.5 h-3.5" />
        <span>Menunggu</span>
      </span>
    );
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] p-4 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-sm text-[#12261a] dark:text-[#e8f3ec] truncate">
            {order.jenis} ·{' '}
            <span className="font-mono-num">
              {order.status === 'Selesai' && order.final ? order.final : order.berat} kg
            </span>
          </p>
          <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-1">
            {counterpart} · {order.metode} · {order.tgl}
          </p>
        </div>
        {renderStatus()}
      </div>

      <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-[#e1e9e3]/80 dark:border-[#243329]">
        <div>
          {order.status === 'Selesai' && order.total != null ? (
            <span className="font-mono-num text-sm font-extrabold text-[#0f7a35] dark:text-[#6ee7a0]">
              {formatRupiah(order.total)}
            </span>
          ) : (
            <span className="text-xs text-[#5f7367] dark:text-[#93a89b]">
              Estimasi{' '}
              <span className="font-mono-num font-semibold text-[#12261a] dark:text-[#e8f3ec]">
                {formatRupiah(order.est)}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {order.status === 'Selesai' && isCollectorView && (
            order.rate ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span className="font-mono-num">{order.rate}/5</span>
              </span>
            ) : (
              onOpenRate && (
                <button
                  type="button"
                  onClick={() => onOpenRate(order.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4] dark:bg-[#0c1510] px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[#12261a] dark:text-[#e8f3ec] hover:border-[#0f7a35] transition-colors whitespace-nowrap"
                >
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  <span>Beri nilai</span>
                </button>
              )
            )
          )}

          {order.status === 'Selesai' && (
            <button
              type="button"
              onClick={() => onOpenReceipt(order.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e1e9e3] dark:border-[#243329] bg-white dark:bg-[#1a2920] px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[#12261a] dark:text-[#e8f3ec] hover:bg-[#f3f7f4] dark:hover:bg-[#23362a] transition-colors whitespace-nowrap"
            >
              <Receipt className="w-3.5 h-3.5 text-[#0f7a35] dark:text-[#6ee7a0]" />
              <span>Lihat struk</span>
            </button>
          )}

          {!isCollectorView && order.status === 'Menunggu' && onOpenVerify && (
            <button
              type="button"
              onClick={() => onOpenVerify(order.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f7a35] hover:bg-[#0c652b] text-white px-3.5 py-1.5 min-h-[36px] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Verifikasi</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
