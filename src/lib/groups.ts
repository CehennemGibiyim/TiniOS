export const GROUPS = ["Memeli", "Evcil Hayvan", "Kuş", "Böcek", "Eklembacaklı", "Amfibi", "Sürüngen", "Balık", "Deniz canlısı", "Bitki", "Mantar", "Mikroorganizma"] as const;

/** Atlasta topluca işlenebilen gruplar (iNaturalist kimlikleri). Bitki ve mantar kayıtları ortam sesi olduğu için yok. */
export const ATLAS_GROUPS = [
  { id: 3, label: "Kuşlar" },
  { id: 20979, label: "Kurbağalar" },
  { id: 40151, label: "Memeliler" },
  { id: 47158, label: "Böcekler" },
  { id: 26036, label: "Sürüngenler" },
  { id: 47178, label: "Balıklar" },
  { id: 1, label: "Bütün hayvanlar" },
] as const;
