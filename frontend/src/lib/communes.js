import { GEOSERVER_WFS_URL } from "./constants";

// Communes and wards of the warning field ({21}, {22}), read from a GeoServer
// layer. Only names are needed, so the geometry is left out (small answer).
// Returns a Map: province name -> its commune names, in Vietnamese order.
export const fetchCommunesByProvince = async (layer) => {
  const params = new URLSearchParams({
    service: "WFS",
    version: "1.0.0",
    request: "GetFeature",
    typeName: layer,
    outputFormat: "application/json",
    propertyName: "tentinh,tenxa",
  });
  const res = await fetch(`${GEOSERVER_WFS_URL}?${params}`);
  if (!res.ok) throw new Error(`Commune WFS failed: ${res.status}`);
  const data = await res.json();

  const byProvince = new Map();
  for (const feature of data.features || []) {
    const province = feature.properties?.tentinh?.trim();
    const name = feature.properties?.tenxa?.trim();
    if (!province || !name) continue;
    if (!byProvince.has(province)) byProvince.set(province, new Set());
    byProvince.get(province).add(name); // Set: a name listed twice counts once
  }

  const sorted = new Map();
  for (const [province, names] of byProvince) {
    sorted.set(province, [...names].sort(compareVi));
  }
  return sorted;
};

// Alphabetical order of Vietnamese names (Đ after D, accents handled)
export const compareVi = (a, b) => a.localeCompare(b, "vi");

// Stored value: { communes: [{ province, name }], wholeProvinces: [province] }.
// Missing parts count as empty lists (drafts may hold anything).
export const readWarningAreas = (value) => ({
  communes: Array.isArray(value?.communes) ? value.communes : [],
  wholeProvinces: Array.isArray(value?.wholeProvinces)
    ? value.wholeProvinces
    : [],
});

// The value to store, or undefined when nothing is chosen (so the field
// counts as empty, like the other fields)
const toStoredValue = ({ communes, wholeProvinces }) =>
  communes.length === 0 && wholeProvinces.length === 0
    ? undefined
    : { communes, wholeProvinces };

// Commune names chosen in one province
export const chosenInProvince = (value, province) =>
  readWarningAreas(value)
    .communes.filter((c) => c.province === province)
    .map((c) => c.name);

// Choose or clear a whole province. Its single communes are dropped: the
// whole province replaces them.
export const setWholeProvince = (value, province, isWhole) => {
  const { communes, wholeProvinces } = readWarningAreas(value);
  return toStoredValue({
    communes: communes.filter((c) => c.province !== province),
    wholeProvinces: isWhole
      ? [...wholeProvinces.filter((p) => p !== province), province]
      : wholeProvinces.filter((p) => p !== province),
  });
};

// Tick or untick one commune. allNames: every commune of its province.
// Ticking the last missing one turns the province into a whole province;
// unticking one of a whole province keeps all the others ticked.
export const toggleCommune = (value, province, name, allNames) => {
  const { communes, wholeProvinces } = readWarningAreas(value);
  const isWhole = wholeProvinces.includes(province);
  const current = isWhole ? allNames : chosenInProvince(value, province);
  const next = current.includes(name)
    ? current.filter((n) => n !== name)
    : [...current, name];

  if (next.length === allNames.length) {
    return setWholeProvince(value, province, true);
  }
  return toStoredValue({
    communes: [
      ...communes.filter((c) => c.province !== province),
      ...next.map((n) => ({ province, name: n })),
    ],
    wholeProvinces: wholeProvinces.filter((p) => p !== province),
  });
};

// Sentences of {21} and {22} (spec "Xã/phường cảnh báo"):
//   {21}: "Tuần Giáo, Mường Ảng (Điện Biên); Mộc Châu (Sơn La)"
//   {22}: "các xã phường thuộc tỉnh Lai Châu, Hà Nội"
// provinceOrder: the 16 provinces in template order. Each part is "" when
// empty. A province with every commune ticked also goes to {22}.
// communesByProvince: from the layer, or null when it could not be loaded.
export const buildWarningAreaTexts = (
  value,
  provinceOrder,
  communesByProvince,
) => {
  const { communes, wholeProvinces } = readWarningAreas(value);
  const partParts = [];
  const wholeNames = [];

  for (const province of orderProvinces(provinceOrder, value)) {
    const names = communes
      .filter((c) => c.province === province)
      .map((c) => c.name)
      .sort(compareVi);
    const allCount = communesByProvince?.get(province)?.length;
    if (
      wholeProvinces.includes(province) ||
      (allCount && names.length >= allCount)
    ) {
      wholeNames.push(province);
    } else if (names.length > 0) {
      partParts.push(`${names.join(", ")} (${province})`);
    }
  }

  return {
    communes: partParts.join("; "),
    wholeProvinces:
      wholeNames.length > 0
        ? `các xã phường thuộc tỉnh ${wholeNames.join(", ")}`
        : "",
  };
};

// Provinces of a value in template order; any province not in the template
// (e.g. renamed later) comes last so it is never lost from the sentence.
export const orderProvinces = (provinceOrder, value) => {
  const { communes, wholeProvinces } = readWarningAreas(value);
  const used = new Set([...communes.map((c) => c.province), ...wholeProvinces]);
  const known = provinceOrder.filter((p) => used.has(p));
  const unknown = [...used].filter((p) => !provinceOrder.includes(p));
  return [...known, ...unknown];
};
