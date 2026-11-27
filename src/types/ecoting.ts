export type Role = 'pengumpul' | 'pengepul';

export type OrderStatus = 'Menunggu' | 'Selesai' | 'Ditolak';

export type DepositMethod = 'Antar sendiri' | 'Dijemput';

export type SortOrder = 'jarak' | 'rating' | 'harga';

export type LedgerAccountKey = 'Persediaan' | 'Kas' | 'Jemput';

export interface WasteCategory {
  id: number;
  name: string;
  defaultPrice: number;
  shortDesc: string;
}

export interface User {
  id: string;
  nama: string;
  usaha?: string;
  alamat?: string;
  email: string;
  pass: string;
  role: Role;
  saldo: number;
  bank: string;
  rek: string;
  harga?: number[];
  jarak?: number;
  rs?: number;
  rn?: number;
}

export interface Order {
  id: number;
  by: string;
  to: string;
  jenis: string;
  jid: number;
  berat: number;
  hrg: number;
  est: number;
  final?: number;
  total?: number;
  metode: DepositMethod;
  alamat: string;
  ongkir: number;
  status: OrderStatus;
  tgl: string;
  rate?: number;
}

export interface Withdrawal {
  u: string;
  m: string;
  n: number;
  t: string;
}

export interface EcotingDB {
  users: User[];
  orders: Order[];
  session: string | null;
  wd: Withdrawal[];
}

export interface LedgerEntry {
  t: string;
  b: string;
  k: string;
  d: number;
  c: number;
}
