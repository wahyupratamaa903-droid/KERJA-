// js/cloud-sync.js - Sinkronisasi Real-Time Supabase (Mode Petugas & Tamu)
import { SUPABASE_SARANA_ENDPOINT, SUPABASE_ANON_KEY } from './config-db.js';

function buatHeaderSupabase(extraHeaders = {}) {
  return {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    ...extraHeaders
  };
}

export async function kirimDataKeServer(daftarSarana) {
  try {
    if (!SUPABASE_SARANA_ENDPOINT || !Array.isArray(daftarSarana) || daftarSarana.length === 0) {
      return false;
    }

    const payload = daftarSarana.map(s => {
      const { fotos, updated_at, ...bersih } = s;
      return {
        id: Number(bersih.id),
        lokasi: bersih.lokasi || 'Tanpa Nama Lokasi',
        tipe: bersih.tipe || 'Billboard',
        jenisLampu: bersih.jenisLampu || 'FL',
        jumlahLampu: Number(bersih.jumlahLampu || 0),
        isBerlampu: bersih.isBerlampu !== undefined
          ? Boolean(bersih.isBerlampu)
          : (bersih.jenisLampu !== 'NONE'),
        koordinat: bersih.koordinat || { lat: -3.8000, lng: 102.2650 },
        riwayatToken: Array.isArray(bersih.riwayatToken) ? bersih.riwayatToken : [],
        updated_at: new Date().toISOString()
      };
    });

    const respon = await fetch(SUPABASE_SARANA_ENDPOINT, {
      method: 'POST',
      headers: buatHeaderSupabase({ 'Prefer': 'resolution=merge-duplicates' }),
      body: JSON.stringify(payload)
    });

    if (!respon.ok) {
      console.error("Gagal upsert ke Supabase:", await respon.text());
      return false;
    }

    // Sinkronkan penghapusan jika ada titik sarana yang dihapus Petugas
    const daftarIdAktif = payload.map(item => item.id).filter(n => !isNaN(n));
    if (daftarIdAktif.length > 0) {
      await fetch(`${SUPABASE_SARANA_ENDPOINT}?id=not.in.(${daftarIdAktif.join(',')})`, {
        method: 'DELETE',
        headers: buatHeaderSupabase()
      }).catch(() => {});
    }

    return true;
  } catch (err) {
    console.error("Gagal sinkronisasi ke Supabase:", err);
    return false;
  }
}

export async function ambilDataDariServer() {
  try {
    if (!SUPABASE_SARANA_ENDPOINT) return [];

    const respon = await fetch(`${SUPABASE_SARANA_ENDPOINT}?select=*&order=id.asc`, {
      method: 'GET',
      headers: buatHeaderSupabase(),
      cache: 'no-store'
    });

    if (respon.ok) {
      const data = await respon.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map(({ updated_at, ...itemSarana }) => itemSarana);
      }
    }
  } catch (err) {
    console.error("Gagal mengambil data Supabase, beralih ke cadangan lokal:", err);
  }

  // Fallback otomatis ke file JSON cadangan jika koneksi internet/cloud terputus
  try {
    const resBackup = await fetch('./backup/data-sarana-live.json', { cache: 'no-store' });
    if (resBackup.ok) {
      const dataBackup = await resBackup.json();
      return Array.isArray(dataBackup) ? dataBackup : [];
    }
  } catch (e) {}

  return [];
}
