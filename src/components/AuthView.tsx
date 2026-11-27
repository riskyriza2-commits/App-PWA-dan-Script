import React, { useState } from 'react';
import { GraduationCap, Truck, Recycle, ArrowRight } from 'lucide-react';
import type { Role, User } from '../types/ecoting';
import { BANK_OPTIONS, WASTE_CATEGORIES } from '../data/ecotingStore';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthViewProps {
  users: User[];
  onLoginSuccess: (userId: string) => void;
  onRegisterSuccess: (newUser: User) => void;
  onToast: (msg: string) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  users,
  onLoginSuccess,
  onRegisterSuccess,
  onToast,
}) => {
  const [mode, setMode] = useState<'masuk' | 'daftar'>('masuk');
  const [role, setRole] = useState<Role>('pengumpul');
  const [nama, setNama] = useState('');
  const [usaha, setUsaha] = useState('');
  const [bank, setBank] = useState<string>(BANK_OPTIONS[0]);
  const [rek, setRek] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [imgError, setImgError] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const found = users.find(
      (u) => u.email === cleanEmail && u.pass === pass && u.role === role,
    );
    if (!found) {
      onToast('Email, kata sandi, atau peran tidak cocok');
      return;
    }
    onLoginSuccess(found.id);
  };

  const handleDemoLogin = (targetRole: Role) => {
    const demoEmail = targetRole === 'pengumpul' ? 'mahasiswa@demo.id' : 'pengepul@demo.id';
    const found = users.find((u) => u.email === demoEmail && u.role === targetRole);
    if (found) {
      onLoginSuccess(found.id);
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nama.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsaha = usaha.trim();
    const cleanRek = rek.replace(/[\s-]/g, '');

    if (!cleanName || !cleanEmail || pass.length < 6) {
      onToast('Isi nama, email, dan sandi minimal 6 karakter');
      return;
    }
    if (role === 'pengepul' && !cleanUsaha) {
      onToast('Isi nama usaha / bank sampah');
      return;
    }
    if (!/^\d{8,16}$/.test(cleanRek)) {
      onToast('Nomor rekening harus 8–16 angka');
      return;
    }
    if (users.some((u) => u.email === cleanEmail)) {
      onToast('Email sudah terdaftar');
      return;
    }

    const newUser: User = {
      id: 'u' + Date.now(),
      nama: cleanName,
      email: cleanEmail,
      pass,
      role,
      saldo: 0,
      bank,
      rek: cleanRek,
      usaha: role === 'pengepul' ? cleanUsaha : undefined,
      ...(role === 'pengepul'
        ? {
            harga: WASTE_CATEGORIES.map((c) => c.defaultPrice),
            jarak: +(0.5 + Math.random() * 2.5).toFixed(1),
            rs: 0,
            rn: 0,
          }
        : {}),
    };

    onRegisterSuccess(newUser);
    onToast(`Akun dibuat. Selamat datang, ${cleanName}`);
  };

  return (
    <div className="min-h-screen bg-[#f3f7f4] dark:bg-[#0c1510] text-[#12261a] dark:text-[#e8f3ec] flex flex-col">
      {/* Top compact bar on desktop & mobile */}
      <header className="w-full max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/ecoting-logo.png"
            alt="Logo ECO-TING"
            className="w-10 h-10 rounded-xl bg-white p-0.5 border border-[#e1e9e3] dark:border-[#243329] shadow-xs object-contain"
          />
          <span className="text-lg font-extrabold tracking-tight text-[#0f7a35] dark:text-[#6ee7a0] whitespace-nowrap">
            ECO-TING
          </span>
        </div>
        <PWAInstallButton variant="compact" onInstalledToast={onToast} />
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pb-10 pt-2 md:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left editorial showcase (Desktop) / Compact hero banner (Mobile) */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-3xl overflow-hidden bg-gradient-to-br from-[#06381a] via-[#0f7a35] to-[#27b04f] text-white p-6 md:p-10 shadow-lg">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-wide text-emerald-100">
              Net Zero Waste Tembalang · Semarang
            </p>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
              Setor sampah terpilah, kelola saldo dan buku besar digital.
            </h1>
            <p className="text-sm md:text-base text-emerald-50/90 max-w-xl leading-relaxed">
              Menghubungkan pengumpul kampus dan warga dengan bank sampah lokal secara transparan. Timbang ulang langsung, struk digital otomatis, dan pencatatan kas terpadu.
            </p>
          </div>

          <div className="mt-6 rounded-2xl overflow-hidden border border-white/15 bg-[#06381a]/40 aspect-[16/9] relative">
            {!imgError ? (
              <img
                src="/src/assets/images/ecoting_campus_recycling_1795779488695.jpg"
                alt="Pemilahan botol plastik, kaleng aluminium, dan kardus di kampus Tembalang"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#06381a]">
                <Recycle className="w-10 h-10 text-emerald-300 mb-2" />
                <p className="font-semibold text-sm">Pemilahan Sampah Terpadu Tembalang</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 flex items-center justify-between text-xs text-white/95">
              <span>5 kategori daur ulang diterima</span>
              <span className="font-mono-num">Mulai Rp1.000 – Rp5.000/kg</span>
            </div>
          </div>
        </section>

        {/* Right auth card */}
        <section className="lg:col-span-5 flex flex-col justify-center">
          <div className="rounded-3xl bg-white dark:bg-[#15211a] border border-[#e1e9e3] dark:border-[#243329] p-6 md:p-7 shadow-sm">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f3f7f4] dark:bg-[#0c1510] mb-5">
              <button
                type="button"
                onClick={() => setMode('masuk')}
                className={`min-h-[42px] rounded-lg text-sm font-bold transition-colors ${
                  mode === 'masuk'
                    ? 'bg-white dark:bg-[#15211a] text-[#0f7a35] dark:text-[#6ee7a0] shadow-xs'
                    : 'text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => setMode('daftar')}
                className={`min-h-[42px] rounded-lg text-sm font-bold transition-colors ${
                  mode === 'daftar'
                    ? 'bg-white dark:bg-[#15211a] text-[#0f7a35] dark:text-[#6ee7a0] shadow-xs'
                    : 'text-[#5f7367] dark:text-[#93a89b] hover:text-[#12261a] dark:hover:text-white'
                }`}
              >
                Daftar
              </button>
            </div>

            {/* Role Selector */}
            <div className="mb-4">
              <span className="block text-xs font-semibold text-[#5f7367] dark:text-[#93a89b] mb-2">
                Saya sebagai
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('pengumpul')}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    role === 'pengumpul'
                      ? 'border-[#0f7a35] bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0]'
                      : 'border-[#e1e9e3] dark:border-[#243329] bg-white dark:bg-[#15211a] text-[#5f7367] dark:text-[#93a89b]'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Pengumpul</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('pengepul')}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    role === 'pengepul'
                      ? 'border-[#0f7a35] bg-[#e9f7ee] dark:bg-[#163322] text-[#0f7a35] dark:text-[#6ee7a0]'
                      : 'border-[#e1e9e3] dark:border-[#243329] bg-white dark:bg-[#15211a] text-[#5f7367] dark:text-[#93a89b]'
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Pengepul</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={mode === 'masuk' ? handleLogin : handleRegister}
              className="space-y-3.5"
            >
              {mode === 'daftar' && (
                <>
                  <div>
                    <label htmlFor="auth-nama" className="block text-xs font-semibold mb-1.5">
                      {role === 'pengepul'
                        ? 'Nama lengkap pemilik / penanggung jawab'
                        : 'Nama lengkap'}
                    </label>
                    <input
                      id="auth-nama"
                      type="text"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      autoComplete="name"
                      placeholder="Contoh: Dina Mahasiswa"
                      className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm focus:outline-2 focus:outline-[#0f7a35]"
                    />
                  </div>

                  {role === 'pengepul' && (
                    <div>
                      <label htmlFor="auth-usaha" className="block text-xs font-semibold mb-1.5">
                        Nama usaha / bank sampah
                      </label>
                      <input
                        id="auth-usaha"
                        type="text"
                        value={usaha}
                        onChange={(e) => setUsaha(e.target.value)}
                        placeholder="Contoh: Bank Sampah Tembalang Hijau"
                        className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm focus:outline-2 focus:outline-[#0f7a35]"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="auth-bank" className="block text-xs font-semibold mb-1.5">
                        Bank / e-wallet
                      </label>
                      <select
                        id="auth-bank"
                        value={bank}
                        onChange={(e) => setBank(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3 py-2.5 text-sm focus:outline-2 focus:outline-[#0f7a35]"
                      >
                        {BANK_OPTIONS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="auth-rek" className="block text-xs font-semibold mb-1.5">
                        No. rekening / e-wallet
                      </label>
                      <input
                        id="auth-rek"
                        type="text"
                        inputMode="numeric"
                        value={rek}
                        onChange={(e) => setRek(e.target.value)}
                        placeholder="8–16 angka"
                        className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm font-mono-num focus:outline-2 focus:outline-[#0f7a35]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold mb-1.5">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="nama@email.id"
                  className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm focus:outline-2 focus:outline-[#0f7a35]"
                />
              </div>

              <div>
                <label htmlFor="auth-pass" className="block text-xs font-semibold mb-1.5">
                  Kata sandi
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
                  placeholder="Minimal 6 karakter"
                  className="w-full min-h-[44px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4]/50 dark:bg-[#0c1510] px-3.5 py-2.5 text-sm focus:outline-2 focus:outline-[#0f7a35]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#0f7a35] to-[#27b04f] hover:from-[#0c652b] hover:to-[#1e9641] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99]"
              >
                <span>{mode === 'masuk' ? 'Masuk ke ECO-TING' : 'Buat akun'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick demo access */}
            <div className="mt-5 pt-4 border-t border-[#e1e9e3] dark:border-[#243329] space-y-2.5">
              <p className="text-xs text-[#5f7367] dark:text-[#93a89b]">
                Akses demo cepat (sandi: <span className="font-mono-num font-semibold">demo123</span>):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('pengumpul')}
                  className="min-h-[40px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4] dark:bg-[#0c1510] hover:border-[#0f7a35] px-3 py-2 text-xs font-semibold transition-colors"
                >
                  Demo Pengumpul
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('pengepul')}
                  className="min-h-[40px] rounded-xl border border-[#e1e9e3] dark:border-[#243329] bg-[#f3f7f4] dark:bg-[#0c1510] hover:border-[#0f7a35] px-3 py-2 text-xs font-semibold transition-colors"
                >
                  Demo Pengepul
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
