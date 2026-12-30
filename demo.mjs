import { fresh, garmentHeat } from "./engine.mjs";

// The first nine IDs are permanent. Old saves reference them by ID.
const wardrobe = [
  // Name, category, color, material, formality, cold-to-hot (null = any), water, wind
  ["Navy crewneck", "Top", "Navy", "Merino wool", 1, 25],
  ["Cable knit", "Top", "Ivory", "Wool", 2, 12],
  ["Oxford shirt", "Top", "Light blue", "Oxford cotton", 2, 55],
  ["Chinos", "Bottom", "Tan", "Cotton twill", 2, 60],
  ["Indigo jeans", "Bottom", "Indigo", "Denim", 1, null],
  ["Wool trousers", "Bottom", "Charcoal", "Wool", 3, 30],
  ["Leather sneakers", "Shoes", "White", "Leather", 1, null],
  [
    "Chelsea boots",
    "Shoes",
    "Brown",
    "Treated leather",
    2,
    24,
    true,
  ],
  [
    "Rain jacket",
    "Coat",
    "Olive",
    "Coated nylon",
    1,
    65,
    true,
    true,
  ],
  ["White tee", "Top", "White", "Cotton jersey", 1, 82],
  ["Forest polo", "Top", "Forest green", "Cotton piqué", 2, 73],
  [
    "Heather hoodie",
    "Midlayer",
    "Heather gray",
    "Cotton fleece",
    1,
    34,
  ],
  [
    "Burgundy cardigan",
    "Midlayer",
    "Burgundy",
    "Merino wool",
    2,
    43,
  ],
  ["Running shorts", "Bottom", "Black", "Polyester", 1, 92],
  ["Linen shorts", "Bottom", "Beige", "Linen", 1, 85],
  ["Black joggers", "Bottom", "Black", "Cotton fleece", 1, 35],
  ["Light wash jeans", "Bottom", "Light blue", "Denim", 1, 54],
  ["Navy blazer", "Midlayer", "Navy", "Wool blend", 3, 57],
  ["Camel overcoat", "Coat", "Camel", "Wool", 3, 21, false, true],
  [
    "Down puffer",
    "Coat",
    "Black",
    "Down and ripstop nylon",
    1,
    5,
    true,
    true,
  ],
  [
    "Sage windbreaker",
    "Coat",
    "Sage green",
    "Nylon",
    1,
    76,
    false,
    true,
  ],
  ["Running shoes", "Shoes", "Gray", "Breathable mesh", 1, 70],
  ["Black loafers", "Shoes", "Black", "Leather", 3, 62],
  ["Ribbed beanie", "Hat", "Rust", "Wool", 1, 10],
  ["Plaid scarf", "Scarf", "Gray", "Wool", 2, 16],
];

export function sampleProfile(saved) {
  const profile = saved ?? fresh();
  if (profile.demoVersion >= 2) return profile;
  const existing = new Map(profile.items.map((i) => [i.id, i]));
  wardrobe.forEach(
    ([name, type, color, material, form, season, water, wind], tile) => {
      const id = "g" + tile;
      const prior = existing.get(id);
      // Do not recreate deleted pieces or overwrite personal edits.
      if (saved && tile < 9 && !prior) return;
      if (prior && prior.tile !== tile) return;
      const item = {
        id,
        tile,
        name,
        type,
        color,
        material,
        form: 1,
        formOverride: String(form),
        weatherMode: season === null ? "any" : "specific",
        season,
        water: water ? "Yes" : "No",
        wind: wind ? "Yes" : "No",
        status: "Ready",
        min: "",
        max: "",
      };
      if (prior) {
        // Preserve supplied values while filling legacy blank controls.
        const defaults = { ...item };
        Object.assign(item, prior);
        for (const field of [
          "name",
          "color",
          "water",
          "wind",
          "material",
          "formOverride",
        ])
          if (!item[field]) item[field] = defaults[field];
        if (prior.weatherMode === "any") item.season = null;
        if (!item.weatherMode) {
          item.weatherMode = "any";
          item.season = null;
        }
      }
      item.heat = garmentHeat(item.type, item.season);
      if (prior) Object.assign(prior, item);
      else profile.items.push(item);
    },
  );
  profile.demoVersion = 2;
  return profile;
}

// null records an explicit removal. Older demo saves have no backPhoto field.
const frontOnly = new Set([0, 9, 10, 23, 24]);

export function sampleBack(piece) {
  return !frontOnly.has(piece.tile) && piece.backPhoto === undefined && !piece.photo &&
    Number.isInteger(piece.tile) && piece.tile >= 0 && piece.tile < wardrobe.length &&
    piece.id === "g" + piece.tile;
}
