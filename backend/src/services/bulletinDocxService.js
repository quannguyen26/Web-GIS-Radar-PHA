import path from "node:path";
import { readFile } from "node:fs/promises";
import { MimeType, TemplateHandler } from "easy-template-x";
import poolApp from "../../libs/dbWebApp.js";
import {
  detectImageType,
  imagePath,
  resolveUploadPath,
} from "../middleware/uploadMiddleware.js";
import {
  buildDocxTexts,
  issueAndImageTimes,
  issueDateOf,
} from "./bulletinTextService.js";

// Template paths in bulletin_templates.docx_path are relative to the backend
// folder and must stay inside backend/templates
const BACKEND_DIR = path.resolve(import.meta.dirname, "../..");
const TEMPLATES_DIR = path.join(BACKEND_DIR, "templates");

const resolveTemplatePath = (docxPath) => {
  const fullPath = path.resolve(BACKEND_DIR, docxPath);
  if (!fullPath.startsWith(TEMPLATES_DIR + path.sep)) {
    throw new Error(`Template path outside templates dir: ${docxPath}`);
  }
  return fullPath;
};

// --- Picture sizes -----------------------------------------------------------

// Width and height in pixels of a PNG or JPG, read from its header;
// null when the header cannot be read
export const imageDimensions = (buffer) => {
  const type = detectImageType(buffer);
  if (type === "png" && buffer.length >= 24) {
    // IHDR chunk: width and height are 4-byte numbers at bytes 16 and 20
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (type === "jpg") {
    // Walk the markers up to a "start of frame" (SOF0-SOF15, except DHT C4,
    // JPG C8, DAC CC), which holds height then width
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) return null;
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      const isFrame =
        marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isFrame) {
        return {
          height: buffer.readUInt16BE(offset + 5),
          width: buffer.readUInt16BE(offset + 7),
        };
      }
      offset += 2 + length;
    }
  }
  return null;
};

// easy-template-x sizes pictures in pixels at 96 dpi
const mmToPx = (mm) => Math.round((mm / 25.4) * 96);

// Largest size with the picture's ratio that fits in a box (mm), in pixels.
// Like CSS object-contain in the web preview.
export const fitInBox = (dimensions, boxWidthMm, boxHeightMm) => {
  if (!dimensions?.width || !dimensions?.height) {
    return { width: mmToPx(boxWidthMm), height: mmToPx(boxHeightMm) };
  }
  const scale = Math.min(
    boxWidthMm / dimensions.width,
    boxHeightMm / dimensions.height,
  );
  return {
    width: mmToPx(dimensions.width * scale),
    height: mmToPx(dimensions.height * scale),
  };
};

// Radar image frame: the template's 11.5 x 9.9 cm ratio (spec "Ngắt trang")
const IMAGE_RATIO = 115 / 99;
const DEFAULT_IMAGE_HEIGHT_MM = 99;
// Signature box of the web preview: 45 x 18 mm
const SIGNATURE_BOX_MM = { width: 45, height: 18 };

const MIME_TYPES = { png: MimeType.Png, jpg: MimeType.Jpeg };

// 1 x 1 light grey (#EEEEEE) PNG, stretched over the frame of a missing image
const EMPTY_IMAGE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN49+4dAAWYAsspex20AAAAAElFTkSuQmCC",
  "base64",
);

// easy-template-x picture value, sized to fit the box
const pictureValue = (buffer, boxWidthMm, boxHeightMm) => ({
  _type: "image",
  source: buffer,
  format: MIME_TYPES[detectImageType(buffer)],
  ...fitInBox(imageDimensions(buffer), boxWidthMm, boxHeightMm),
});

// Reads an uploaded file; null when it is gone (draft points to a deleted file)
const readUpload = async (relativePath) => {
  try {
    return await readFile(resolveUploadPath(relativePath));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
};

// --- Data the document needs ----------------------------------------------

/** Organization and author details printed in a bulletin. */
export const findDocumentContext = async (organizationId, authorId) => {
  const result = await poolApp.query(
    `SELECT o.file_code, o.doc_symbol, o.place_name,
            u.full_name, u.signature_path
     FROM organizations o, users u
     WHERE o.id = $1 AND u.id = $2`,
    [organizationId, authorId],
  );
  return result.rows[0] ?? null;
};

// --- File name -------------------------------------------------------------

/**
 * File name without extension (spec "Tên file và tiêu đề mail"):
 * PDIN_DONG_20260928_01h20, or PDIN_MLDR_... when the title says "DIỆN RỘNG".
 * A draft without issue time or image time: PDIN_DONG_nhap-<id>.
 */
export const bulletinFileName = ({ fileCode, fields, values, bulletinId }) => {
  const titleField = fields.find((f) => f.key === "title");
  const title = String(values[titleField?.key] ?? "");
  const kind = title.toLocaleUpperCase("vi").includes("DIỆN RỘNG")
    ? "MLDR"
    : "DONG";
  const code = fileCode || "XXXX";

  const { issueTime, imageTime } = issueAndImageTimes(fields, values);
  const date = issueDateOf(issueTime, imageTime);
  if (!date) return `${code}_${kind}_nhap-${bulletinId}`;

  const p = (n) => String(n).padStart(2, "0");
  const [hour, minute] = issueTime.split(":");
  return `${code}_${kind}_${date.year}${p(date.month)}${p(date.day)}_${hour}h${minute}`;
};

// --- Document ----------------------------------------------------------------

/**
 * Fill the bulletin's docx template. Missing values print "…"; a missing
 * radar image or signature prints a short note in its place.
 * bulletin: a bulletins row; template: its bulletin_templates row.
 * Returns { buffer, fileName } (fileName with ".docx").
 */
export const buildBulletinDocx = async (bulletin, template) => {
  if (!template.docx_path) {
    throw new Error(`Template ${template.id} has no docx_path`);
  }
  const fields = template.fields;
  const values = bulletin.field_values ?? {};
  const context = await findDocumentContext(
    bulletin.organization_id,
    bulletin.author_id,
  );

  const data = buildDocxTexts(fields, values, {
    bulletinNumber: bulletin.bulletin_number ?? null, // given when published
    authorName: context?.full_name,
    docSymbol: context?.doc_symbol,
    placeName: context?.place_name,
  });

  // Radar image: fitted into the 11.5 x 9.9 frame at the author's height
  const imageField = fields.find((f) => f.type === "image");
  const image = imageField ? values[imageField.key] : null;
  const imageBuffer = image?.fileName
    ? await readUpload(imagePath("radar-images", bulletin.author_id, image.fileName))
    : null;
  if (imageField) {
    const heightMm = image?.heightMm ?? DEFAULT_IMAGE_HEIGHT_MM;
    // No picture yet: a light grey box of the frame's size (left alone, the
    // template's sample radar picture would be printed instead)
    data[imageField.key] = imageBuffer
      ? pictureValue(imageBuffer, heightMm * IMAGE_RATIO, heightMm)
      : {
          ...pictureValue(EMPTY_IMAGE, 0, 0),
          ...fitInBox(null, heightMm * IMAGE_RATIO, heightMm),
        };
  }

  // Signature: picture of the author's account, or a note
  const signatureField = fields.find((f) => f.type === "signature");
  if (signatureField) {
    const signature = context?.signature_path
      ? await readUpload(context.signature_path)
      : null;
    data[signatureField.key] = signature
      ? pictureValue(signature, SIGNATURE_BOX_MM.width, SIGNATURE_BOX_MM.height)
      : "(Chưa có chữ ký)";
  }

  const templateBuffer = await readFile(resolveTemplatePath(template.docx_path));
  const buffer = await new TemplateHandler().process(templateBuffer, data);
  const fileName = bulletinFileName({
    fileCode: context?.file_code,
    fields,
    values,
    bulletinId: bulletin.id,
  });
  return { buffer, fileName: `${fileName}.docx` };
};
