/**
 * Bir canlı grubunun sesi aranırken bakılan en düşük frekans.
 * Saha kayıtlarında pes bölge çoğunlukla rüzgâr, motor ve elektrik uğultusudur;
 * o bölgede seslenmediği bilinen gruplarda oraya hiç bakılmaz.
 */
import type { SteadyNoise } from "./analyse";

const FLOORS: { name: string; id: number; hz: number; steady?: SteadyNoise; minRate?: number }[] = [
  // İnfrasese inenler
  { name: "Mysticeti", id: 424321, hz: 10 },
  { name: "Proboscidea", id: 43691, hz: 10 },
  { name: "Crocodylia", id: 26039, hz: 10 },
  { name: "Casuariiformes", id: 367702, hz: 10 },
  // Kanat vızıltısı pes olanlar
  { name: "Hymenoptera", id: 47201, hz: 80, steady: "none" },
  { name: "Diptera", id: 47822, hz: 80, steady: "none" },
  // 1 kHz altında seslenmeyenler
  { name: "Passeriformes", id: 7251, hz: 1000 },
  { name: "Apodiformes", id: 1583761, hz: 1000 },
  { name: "Piciformes", id: 17550, hz: 1000 },
  { name: "Psittaciformes", id: 18874, hz: 1000 },
  { name: "Orthoptera", id: 47651, hz: 1000 },
  { name: "Cicadoidea", id: 50190, hz: 1000 },
  // Yarasalar ultrasesle seslenir: yalnızca yüksek örnekleme hızlı kayıtlar gerçek değeri taşır
  { name: "Chiroptera", id: 40268, hz: 10000, minRate: 96000, steady: "all" },
  { name: "Rodentia", id: 43698, hz: 1000 },
];
export const DEFAULT_FLOOR = 200;

/**
 * lineage: sınıflandırma adları ya da iNaturalist kimlikleri.
 * steady: sürekli tonun arka plan sayılacağı bölge (bkz. SteadyNoise).
 * minRate: kaydın bu örnekleme hızından düşük olması hâlinde ölçüm yapılamaz.
 */
export function searchBand(lineage: readonly (string | number)[]): { minHz: number; steady: SteadyNoise; minRate: number } {
  const hit = FLOORS.find((f) => lineage.includes(f.name) || lineage.includes(f.id));
  return { minHz: hit?.hz ?? DEFAULT_FLOOR, steady: hit?.steady ?? "low", minRate: hit?.minRate ?? 0 };
}
