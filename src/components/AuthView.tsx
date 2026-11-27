import React, { useState } from 'react';
import { ArrowLeft, Leaf, User as UserIcon } from 'lucide-react';
import type { Role, User } from '../types/ecoting';
import { BANK_OPTIONS, WASTE_CATEGORIES } from '../data/ecotingStore';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthViewProps {
  users: User[];
  onLoginSuccess: (userId: string) => void;
  onRegisterSuccess: (newUser: User) => void;
  onToast: (msg: string) => void;
}

type AuthScreen = 'splash' | 'signin' | 'role' | 'signup';

export const AuthView: React.FC<AuthViewProps> = ({
  users,
  onLoginSuccess,
  onRegisterSuccess,
  onToast,
}) => {
  const [screen, setScreen] = useState<AuthScreen>('splash');
  const [role, setRole] = useState<Role>('pengumpul');
  const [nama, setNama] = useState('');
  const [alamat, setAlamat] = useState('');
  const [usaha, setUsaha] = useState('');
  const [bank, setBank] = useState<string>(BANK_OPTIONS[0]);
  const [rek, setRek] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const matchedByCreds = users.find(
      (u) => u.email === cleanEmail && u.pass === pass,
    );
    if (!matchedByCreds) {
      onToast('Email atau kata sandi tidak cocok');
      return;
    }
    onLoginSuccess(matchedByCreds.id);
  };

  const handleDemoLogin = (targetRole: Role) => {
    const demoEmail =
      targetRole === 'pengumpul' ? 'mahasiswa@demo.id' : 'pengepul@demo.id';
    const found = users.find(
      (u) => u.email === demoEmail && u.role === targetRole,
    );
    if (found) {
      onLoginSuccess(found.id);
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nama.trim();
    const cleanAlamat = alamat.trim();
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
      alamat: cleanAlamat || 'Tembalang, Semarang',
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
    <div className="min-h-screen relative overflow-hidden bg-white dark:bg-[#0c1510] text-[#102b18] dark:text-[#e8f3ec] flex flex-col">
      {/* Top vivid green strip + misty green aura matching Figma */}
      <div className="h-3 bg-[#24c23b] w-full shrink-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-3 inset-x-0 h-44 bg-gradient-to-b from-[#7ad886]/55 via-[#b9ebc0]/25 to-transparent dark:from-[#1b6b2d]/40 dark:via-[#12451e]/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-48 bg-gradient-to-t from-[#7ad886]/60 via-[#b9ebc0]/25 to-transparent dark:from-[#1b6b2d]/40 dark:via-[#12451e]/15"
      />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-md md:max-w-lg mx-auto px-5 pt-4 flex items-center justify-between gap-3">
        {screen !== 'splash' ? (
          <button
            type="button"
            onClick={() =>
              setScreen(
                screen === 'signup'
                  ? 'role'
                  : screen === 'role'
                    ? 'signin'
                    : 'splash',
              )
            }
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-bold text-[#144522] dark:text-[#8be69c] hover:opacity-80"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        ) : (
          <span className="text-xs font-bold text-[#144522] dark:text-[#8be69c]">
            Tembalang · Bank Sampah Digital
          </span>
        )}
        <PWAInstallButton variant="compact" onInstalledToast={onToast} />
      </header>

      {/* Main Centered Mobile/Tablet Frame */}
      <main className="relative z-10 flex-1 w-full max-w-md mx-auto px-6 py-8 flex flex-col justify-center">
        {/* SCREEN 1: SPLASH */}
        {screen === 'splash' && (
          <div className="flex flex-col items-center text-center space-y-6 py-8">
            <div className="w-44 h-44 rounded-3xl bg-white/90 p-3 shadow-sm border border-[#d6ecd8] flex items-center justify-center">
              <img
                src="/ecoting-logo.png"
                alt="Logo ECO-TING"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#0c3518] dark:text-white">
                ECO-TING
              </h1>
              <p className="text-xs text-[#3b5d44] dark:text-[#9fc2a7] max-w-xs mx-auto">
                Setor sampah terpilah, kelola saldo digital, dan buku besar otomatis.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setScreen('signin')}
              className="w-48 min-h-[46px] rounded-full bg-[#2eb547] hover:bg-[#239c3a] text-white font-extrabold text-sm tracking-wider uppercase shadow-md transition-all active:scale-[0.98]"
            >
              MULAI
            </button>
          </div>
        )}

        {/* SCREEN 2: SIGN-IN */}
        {screen === 'signin' && (
          <div className="flex flex-col items-center space-y-6 py-4">
            {/* Minimalist Two-Leaf Mark matching Figma */}
            <div className="w-20 h-20 rounded-full bg-[#e9f7eb] dark:bg-[#163322] border border-[#96d39f] dark:border-[#2a5c38] flex items-center justify-center text-[#3a7b42] dark:text-[#6ee7a0]">
              <Leaf className="w-10 h-10" />
            </div>

            <form onSubmit={handleLogin} className="w-full space-y-3.5">
              <div>
                <label htmlFor="signin-email" className="sr-only">
                  Masukan Email Anda
                </label>
                <input
                  id="signin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="Masukan Email Anda"
                  className="w-full min-h-[46px] rounded-full border-2 border-[#3a7b42] dark:border-[#4b9955] bg-white/95 dark:bg-[#15211a] px-5 py-2.5 text-sm text-center placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
                />
              </div>

              <div>
                <label htmlFor="signin-pass" className="sr-only">
                  Masukan Password Anda
                </label>
                <input
                  id="signin-pass"
                  type="password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Masukan Password Anda"
                  className="w-full min-h-[46px] rounded-full border-2 border-[#3a7b42] dark:border-[#4b9955] bg-white/95 dark:bg-[#15211a] px-5 py-2.5 text-sm text-center placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="submit"
                  className="min-h-[44px] rounded-full bg-[#4b8b42] hover:bg-[#3b7533] text-white font-bold text-sm shadow-xs transition-colors"
                >
                  Sign-in
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('role')}
                  className="min-h-[44px] rounded-full bg-[#4b8b42] hover:bg-[#3b7533] text-white font-bold text-sm shadow-xs transition-colors"
                >
                  Sign-up
                </button>
              </div>
            </form>

            {/* Quick demo buttons */}
            <div className="w-full pt-4 border-t border-[#d6ecd8] dark:border-[#243329] text-center space-y-2">
              <p className="text-[11px] text-[#4c6b53] dark:text-[#93a89b]">
                Akses demo cepat (sandi: <span className="font-mono-num font-bold">demo123</span>)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('pengumpul')}
                  className="min-h-[38px] rounded-full border border-[#3a7b42]/50 bg-white/80 dark:bg-[#15211a] hover:border-[#2eb547] px-3 text-xs font-semibold transition-colors"
                >
                  Demo Pengumpul
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('pengepul')}
                  className="min-h-[38px] rounded-full border border-[#3a7b42]/50 bg-white/80 dark:bg-[#15211a] hover:border-[#2eb547] px-3 text-xs font-semibold transition-colors"
                >
                  Demo Pengepul
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 3: SAYA ADALAH */}
        {screen === 'role' && (
          <div className="flex flex-col items-center space-y-6 py-6">
            <div className="flex flex-col items-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-[#102b18] text-white flex items-center justify-center shadow-sm">
                <UserIcon className="w-8 h-8" />
              </div>
              <p className="text-sm font-bold text-[#102b18] dark:text-[#e8f3ec]">
                Saya adalah:
              </p>
            </div>

            <div className="w-full space-y-3.5">
              <button
                type="button"
                onClick={() => {
                  setRole('pengumpul');
                  setScreen('signup');
                }}
                className="w-full min-h-[50px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] hover:bg-[#e9f7eb] dark:hover:bg-[#1c3824] font-extrabold text-sm tracking-wide text-[#102b18] dark:text-white transition-colors"
              >
                PENGUMPUL
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('pengepul');
                  setScreen('signup');
                }}
                className="w-full min-h-[50px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] hover:bg-[#e9f7eb] dark:hover:bg-[#1c3824] font-extrabold text-sm tracking-wide text-[#102b18] dark:text-white transition-colors"
              >
                PENGEPUL
              </button>
            </div>
          </div>
        )}

        {/* SCREEN 4: SIGN-UP */}
        {screen === 'signup' && (
          <div className="flex flex-col items-center space-y-4 py-2">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-extrabold tracking-wide text-[#0c3518] dark:text-white uppercase">
                {role === 'pengumpul' ? 'PENGUMPUL' : 'PENGEPUL'}
              </h2>
              {/* Role Silhouette Vector matching Figma */}
              {role === 'pengumpul' ? (
                <svg
                  viewBox="0 0 64 64"
                  className="w-14 h-14 mx-auto text-[#102b18] dark:text-[#8be69c]"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <circle cx="34" cy="12" r="6" />
                  <path d="M22 24c0-4 4-6 8-6h7c4 0 7 3 8 7l3 11-5 2-3-9-2 12 7 15h-6l-6-12-6 12h-6l6-16-2-10-4 7-4-3 4-10z" />
                  <path d="M12 24c0-4 4-6 8-5l3 10c1 4-2 8-6 8s-6-4-5-8z" opacity="0.85" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 64 64"
                  className="w-14 h-14 mx-auto text-[#102b18] dark:text-[#8be69c]"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <circle cx="22" cy="14" r="5.5" />
                  <path d="M12 36c0-8 4-13 10-13s9 4 11 10l4 6-4 3-5-6v12H12V36z" />
                  <rect x="34" y="34" width="18" height="8" rx="4" opacity="0.9" />
                  <rect x="36" y="44" width="18" height="8" rx="4" opacity="0.75" />
                </svg>
              )}
            </div>

            <form onSubmit={handleRegister} className="w-full space-y-2.5">
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                autoComplete="name"
                placeholder={
                  role === 'pengepul' ? 'Nama Penanggung Jawab' : 'Nama'
                }
                className="w-full min-h-[42px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] px-4 py-2 text-sm placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
              />

              {role === 'pengepul' && (
                <input
                  type="text"
                  value={usaha}
                  onChange={(e) => setUsaha(e.target.value)}
                  placeholder="Nama Usaha / Bank Sampah"
                  className="w-full min-h-[42px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] px-4 py-2 text-sm placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
                />
              )}

              <input
                type="text"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Alamat"
                className="w-full min-h-[42px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] px-4 py-2 text-sm placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
              />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="Email"
                className="w-full min-h-[42px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] px-4 py-2 text-sm placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
              />

              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                autoComplete="new-password"
                placeholder="Password (min. 6 karakter)"
                className="w-full min-h-[42px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] px-4 py-2 text-sm placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
              />

              <div className="grid grid-cols-5 gap-2">
                <select
                  aria-label="Bank atau e-wallet"
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="col-span-2 min-h-[42px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
                >
                  {BANK_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rek}
                  onChange={(e) => setRek(e.target.value)}
                  placeholder="No Rekening"
                  className="col-span-3 min-h-[42px] rounded-full border-2 border-[#3a7b42] bg-white/95 dark:bg-[#15211a] px-4 py-2 text-sm font-mono-num placeholder:text-[#55705c] focus:outline-none focus:ring-2 focus:ring-[#2eb547]"
                />
              </div>

              <div className="pt-2 flex justify-center">
                <button
                  type="submit"
                  className="w-40 min-h-[44px] rounded-full bg-[#4b8b42] hover:bg-[#3b7533] text-white font-bold text-sm shadow-sm transition-colors"
                >
                  Sign-up
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
