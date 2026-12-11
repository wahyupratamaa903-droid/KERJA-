// js/db.js - Mesin Siaran Cloud Terpadu (Supabase Live)
import { kirimDataKeServer, ambilDataDariServer } from './cloud-sync.js';

// 1. Unggah seluruh sarana lokal ke Supabase untuk dilihat publik/tamu
export async function siarkanDataKeCloud(daftarSarana) {
  if (!daftarSarana || daftarSarana.length === 0) {
    throw new Error("Tidak ada data untuk disiarkan.");
  }

  const sukses = await kirimDataKeServer(daftarSarana);
  if (!sukses) {
    throw new Error("Gagal menyiarkan data ke Supabase.");
  }

  return {
    statusAktif: true,
    totalTitik: daftarSarana.length,
    waktuUpdate: new Date().toISOString()
  };
}

// 2. Tarik data siaran untuk penonton / tamu yang membuka web
export async function ambilDataSiaranCloud() {
  const hasil = await ambilDataDariServer();
  return {
    daftarSarana: hasil,
    infoMeta: {
      statusAktif: hasil.length > 0,
      totalTitik: hasil.length,
      waktuUpdate: new Date().toISOString()
    }
  };
}
