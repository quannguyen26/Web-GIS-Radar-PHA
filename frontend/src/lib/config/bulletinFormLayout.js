// Sections of the compose form (design "Soạn bản tin"), by template code.
// Each section lists field keys in display order. A template field that no
// section lists goes to a last "Khác" section, so a field added to
// fields.json still shows up without changing this file.
export const bulletinFormLayouts = {
  RADAR_STATION_STORM: [
    {
      title: "1. Thông tin chung",
      keys: ["title", "bulletinNumber", "issueDate"],
    },
    {
      title: "2. Ảnh ra đa",
      keys: ["radarImage", "imageTime"],
    },
    {
      title: "3. Hiện trạng",
      keys: [
        "intro",
        "provinces",
        "zmax",
        "zmaxProvinces",
        "direction",
        "speedMin",
        "speedMax",
      ],
    },
    {
      title: "4. Dự báo 1–3 giờ tới",
      keys: ["forecast", "warningAreas", "hazards"],
    },
    {
      title: "5. Ban hành",
      keys: ["issueTime", "authorName"],
    },
  ],
};

// Template fields never shown as a form box (not even under "Khác"):
// they only appear in the preview. Signature {26}: taken from the account.
// Observation time {6}, {7}: always the image time (hidden 07/12/2026).
export const bulletinFormHiddenKeys = {
  RADAR_STATION_STORM: ["signature", "observationTime"],
};

// Title of the section that collects fields not listed above
export const OTHER_SECTION_TITLE = "Khác";
