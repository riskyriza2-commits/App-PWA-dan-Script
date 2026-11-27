import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DrawerModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const DrawerModal: React.FC<DrawerModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'md:max-w-xl',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white dark:bg-[#15211a] text-[#12261a] dark:text-[#e8f3ec] rounded-t-3xl md:rounded-2xl shadow-2xl border-t md:border border-[#e1e9e3] dark:border-[#243329] max-h-[90vh] flex flex-col overflow-hidden transition-transform duration-200`}
      >
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-start justify-between gap-4 px-5 pt-3 md:pt-5 pb-3 border-b border-[#e1e9e3] dark:border-[#243329] shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#12261a] dark:text-[#e8f3ec]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b] mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[#5f7367] dark:text-[#93a89b] hover:bg-[#f3f7f4] dark:hover:bg-[#1e2f25] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 pb-safe overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};
