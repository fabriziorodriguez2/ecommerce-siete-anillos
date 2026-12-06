import type { Material, MaterialCode } from "@/modules/catalog/types";

const materialLabels: Record<MaterialCode, Material> = {
  SILVER_925: "Plata 925",
  SILVER_950: "Plata 950",
  GOLD: "Oro",
  SILVER_GOLD: "Plata y oro",
  STONES: "Piedras",
};

const materialCodes = Object.keys(materialLabels) as MaterialCode[];
const materials = materialCodes.map((code) => materialLabels[code]);

function materialCodeFromLabel(label: Material): MaterialCode {
  const entry = materialCodes.find((code) => materialLabels[code] === label);
  if (!entry) throw new Error("Material no soportado");
  return entry;
}

export { materialCodeFromLabel, materialCodes, materialLabels, materials };
