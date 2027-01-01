import { YONTEM_BASLIK_SES_GERCEK, YONTEM_BASLIK_UC_KAYNAK, YONTEM_BASLIK_TEK_KOD, YONTEM_BASLIK_BELGESEL, YONTEM_BASLIK_GUVENLI, GERCEK_KAYIT_ETIKETI, SES_MODELI_ETIKETI, SAF_TON_ETIKETI, ARSIVDE_ISLENMIS_ETIKETI, KAYITTAN_OTOMATIK_OLCUM_ETIKETI, ATLAS_OLCUMU_ETIKETI, AKRABA_BILGISI_ETIKETI, GERCEK_KAYIT_ACIKLAMASI, SES_MODELI_ACIKLAMASI, SAF_TON_ACIKLAMASI, ARSIVDE_ISLENMIS_ACIKLAMASI, KAYITTAN_OTOMATIK_OLCUM_ACIKLAMASI, ATLAS_OLCUMU_ACIKLAMASI, AKRABA_BILGISI_ACIKLAMASI, YONTEM_FREKANS_YOK_NOTU, KANIT_DUZEYLERI_NOTU, TEK_KOD_ACIKLAMASI, BELGESEL_YONTEM_ACIKLAMASI, GUVENLI_DINLEME_METNI, KANIT_DUZEYI_3_ACIKLAMASI, KANIT_DUZEYI_2_ACIKLAMASI, KANIT_DUZEYI_1_ACIKLAMASI, KANIT_DUZEYI_0_ACIKLAMASI, KANIT_DUZEYLERI_METNI } from "@/lib/mode";
import { Evidence } from "../bits";

const LV: [number, string][] = [
  [3, KANIT_DUZEYI_3_ACIKLAMASI],
  [2, KANIT_DUZEYI_2_ACIKLAMASI],
  [1, KANIT_DUZEYI_1_ACIKLAMASI],
  [0, KANIT_DUZEYI_0_ACIKLAMASI],
];
export function Method() {
  return (
    <div className="grid max-w-[68ch] gap-6 p-4 @md:p-6">
      <section><h2 className="text-[24px] font-bold">{YONTEM_BASLIK_SES_GERCEK}</h2>
        <dl className="mt-2 grid gap-3">
          <div><dt className="font-semibold">{GERCEK_KAYIT_ETIKETI}</dt><dd>{GERCEK_KAYIT_ACIKLAMASI}</dd></div>
          <div><dt className="font-semibold">{SES_MODELI_ETIKETI}</dt><dd>{SES_MODELI_ACIKLAMASI}</dd></div>
          <div><dt className="font-semibold">{SAF_TON_ETIKETI}</dt><dd>{SAF_TON_ACIKLAMASI}</dd></div>
        </dl>
      </section>
      <section><h2 className="text-[24px] font-bold">{YONTEM_BASLIK_UC_KAYNAK}</h2>
        <dl className="mt-2 grid gap-3">
          <div><dt className="font-semibold">{ARSIVDE_ISLENMIS_ETIKETI}</dt><dd>{ARSIVDE_ISLENMIS_ACIKLAMASI}</dd></div>
          <div><dt className="font-semibold">{KAYITTAN_OTOMATIK_OLCUM_ETIKETI}</dt><dd>{KAYITTAN_OTOMATIK_OLCUM_ACIKLAMASI}</dd></div>
          <div><dt className="font-semibold">{ATLAS_OLCUMU_ETIKETI}</dt><dd>{ATLAS_OLCUMU_ACIKLAMASI}</dd></div>
          <div><dt className="font-semibold">{AKRABA_BILGISI_ETIKETI}</dt><dd>{AKRABA_BILGISI_ACIKLAMASI}</dd></div>
        </dl>
        <p className="mt-3">{YONTEM_FREKANS_YOK_NOTU}</p>
      </section>
      <section><h2 className="text-[24px] font-bold">{KANIT_DUZEYLERI_METNI}</h2>
        <ul className="mt-2 grid gap-3">{LV.map(([l, t]) => <li key={l}><Evidence level={l} /><p>{t}</p></li>)}</ul>
        <p className="mt-3">{KANIT_DUZEYLERI_NOTU}</p>
      </section>
      <section><h2 className="text-[24px] font-bold">{YONTEM_BASLIK_TEK_KOD}</h2><p className="mt-2">{TEK_KOD_ACIKLAMASI}</p></section>
      <section><h2 className="text-[24px] font-bold">{YONTEM_BASLIK_BELGESEL}</h2><p className="mt-2">{BELGESEL_YONTEM_ACIKLAMASI}</p></section>
      <section><h2 className="text-[24px] font-bold">{YONTEM_BASLIK_GUVENLI}</h2><p className="mt-2">{GUVENLI_DINLEME_METNI}</p></section>
    </div>
  );
}
