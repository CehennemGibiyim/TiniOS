/** Belgesel arşivinin sınıfları. taxa: bu sınıfa giren iNaturalist/GBIF grup adları. */
export type DocClass = { id: string; label: string; taxa: string[] };

export const DOC_CLASSES: DocClass[] = [
  { id: "memeliler", label: "Memeliler", taxa: ["Mammalia"] },
  { id: "kuslar", label: "Kuşlar", taxa: ["Aves"] },
  { id: "surungenler", label: "Sürüngenler", taxa: ["Reptilia", "Squamata", "Testudines", "Crocodylia"] },
  { id: "amfibiler", label: "Kurbağalar ve semenderler", taxa: ["Amphibia"] },
  { id: "baliklar", label: "Balıklar", taxa: ["Actinopterygii", "Elasmobranchii", "Chondrichthyes", "Sarcopterygii", "Petromyzonti", "Myxini"] },
  { id: "bocekler", label: "Böcekler", taxa: ["Insecta", "Hexapoda"] },
  { id: "orumcekler", label: "Örümcekler ve akrepler", taxa: ["Arachnida", "Chelicerata"] },
  { id: "kabuklular", label: "Kabuklular", taxa: ["Crustacea", "Malacostraca", "Branchiopoda", "Maxillopoda", "Thecostraca"] },
  { id: "yumusakcalar", label: "Yumuşakçalar", taxa: ["Mollusca"] },
  { id: "denizanalari", label: "Denizanaları, mercanlar, süngerler", taxa: ["Cnidaria", "Ctenophora", "Porifera"] },
  { id: "derisidikenliler", label: "Denizyıldızları ve denizkestaneleri", taxa: ["Echinodermata"] },
  { id: "solucanlar", label: "Solucanlar", taxa: ["Annelida", "Nematoda", "Platyhelminthes", "Nemertea"] },
  { id: "mikro-hayvanlar", label: "Mikroskobik hayvanlar", taxa: ["Tardigrada", "Rotifera", "Gastrotricha"] },
  { id: "bitkiler", label: "Bitkiler ve ağaçlar", taxa: ["Plantae", "Tracheophyta"] },
  { id: "mantarlar", label: "Mantarlar ve likenler", taxa: ["Fungi"] },
  { id: "bakteriler", label: "Bakteriler, arkeler, virüsler", taxa: ["Bacteria", "Archaea", "Viruses"] },
  { id: "tek-hucreliler", label: "Tek hücreliler ve algler", taxa: ["Protozoa", "Chromista", "Chlorophyta"] },
  { id: "genel", label: "Yaşam alanları ve karışık", taxa: [] },
];
export const isDocClass = (v: unknown): v is string => DOC_CLASSES.some((c) => c.id === v);

/** Soy zincirinde en özel eşleşen sınıf (en sondaki grup kazanır) */
export function classOfLineage(lineage: string[]): string {
  for (let i = lineage.length - 1; i >= 0; i--) {
    const hit = DOC_CLASSES.find((c) => c.taxa.includes(lineage[i]));
    if (hit) return hit.id;
  }
  return "genel";
}
