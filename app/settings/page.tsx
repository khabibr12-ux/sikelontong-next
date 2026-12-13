import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ensurePosSchema } from "@/lib/pos-schema";
import { updatePaymentSettings } from "./actions";

export const dynamic = "force-dynamic";

export default async function PaymentSettingsPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  await requireRole("admin");
  await ensurePosSchema();
  const params = await searchParams;
  const settings = await prisma.storeSetting.findMany();
  const value = (key: string) => settings.find((item) => item.key === key)?.value ?? "";

  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">Administrasi</p><h1>Pengaturan Pembayaran</h1><p className="muted">Atur QRIS dan informasi rekening transfer toko.</p></div></div>
      {params.success && <div className="success" role="status">{params.success}</div>}
      {params.error && <div className="error" role="alert">{params.error}</div>}
      <div className="panel settings-panel">
        <form action={updatePaymentSettings} encType="multipart/form-data" className="form-stack">
          <div className="form-group">
            <label className="checkbox-label"><input type="checkbox" name="qrisEnabled" defaultChecked={value("qris_enabled") !== "false"} /> Aktifkan metode QRIS</label>
          </div>
          <input type="hidden" name="currentQrisImage" value={value("qris_image")} />
          <div className="form-group"><label>Foto/QRIS gambar</label>{value("qris_image") && <img className="qris-setting-preview" src="/api/settings/qris" alt="QRIS toko" />}<input className="field" type="file" name="qrisImage" accept="image/png,image/jpeg,image/webp" /></div>
          <div className="form-grid">
            <div className="form-group"><label htmlFor="bankName">Nama bank</label><input className="field" id="bankName" name="bankName" defaultValue={value("bank_name")} placeholder="Contoh: BCA" /></div>
            <div className="form-group"><label htmlFor="bankAccount">Nomor rekening</label><input className="field" id="bankAccount" name="bankAccount" defaultValue={value("bank_account")} inputMode="numeric" placeholder="Nomor rekening" /></div>
            <div className="form-group full"><label htmlFor="accountName">Nama pemilik rekening</label><input className="field" id="accountName" name="accountName" defaultValue={value("account_name")} placeholder="Nama toko atau pemilik" /></div>
          </div>
          <div className="form-actions"><button className="button button-primary" type="submit">Simpan pengaturan</button></div>
        </form>
      </div>
    </div>
  );
}
