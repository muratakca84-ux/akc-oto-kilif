import { BRANDS } from "./araclar-markalar.js";
import { MODELS_1 } from "./araclar-modeller-1.js";
import { MODELS_2 } from "./araclar-modeller-2.js";

export { BRANDS };

// Hava yastığı notu her modelde aynı cümle olmasın diye model verisinden ayıklanır,
// sayfa şablonunda tek bir standart açıklama olarak gösterilir.
const GENERIC_AIRBAG = /hava yastığı.*(açılmasını engellemeyecek|dikkate al)/i;

export const MODELS = [...MODELS_1, ...MODELS_2].map((model) => ({
  ...model,
  seatNotes: model.seatNotes.filter((note) => !GENERIC_AIRBAG.test(note)),
}));

export const VEHICLE_TYPE_LABELS = {
  binek: "Binek",
  suv: "SUV",
  "hafif-ticari": "Hafif ticari",
  ticari: "Ticari",
};

export function getBrand(slug) {
  return BRANDS.find((brand) => brand.slug === slug);
}

export function getModel(brandSlug, modelSlug) {
  return MODELS.find((model) => model.brand === brandSlug && model.slug === modelSlug);
}

export function modelsOf(brandSlug) {
  return MODELS.filter((model) => model.brand === brandSlug);
}

/** "fiat/egea" → model kaydı (ilişkili bağlantılar için). */
export function modelByKey(key) {
  const [brandSlug, modelSlug] = String(key).split("/");
  return getModel(brandSlug, modelSlug);
}
