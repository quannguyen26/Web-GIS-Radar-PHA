import {
  findActiveTemplate,
  findTemplateById,
} from "../services/bulletinTemplateService.js";

/** Turn a bulletin_templates row (snake_case) into the object sent back. */
const toTemplateDTO = (template) => ({
  id: template.id,
  code: template.code,
  version: template.version,
  name: template.name,
  organizationType: template.organization_type,
  fields: template.fields,
});

// GET /api/bulletin-templates/current
// The active template for the caller's organization type (from the token),
// with its field description. 404 if that type has no template yet.
export const getCurrentTemplate = async (req, res) => {
  try {
    const template = await findActiveTemplate(req.user.organizationType);
    if (!template) {
      return res
        .status(404)
        .json({ message: "Chưa có mẫu bản tin cho loại đơn vị của bạn" });
    }
    return res.status(200).json(toTemplateDTO(template));
  } catch (error) {
    console.error("Lỗi khi gọi getCurrentTemplate", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// GET /api/bulletin-templates/:id
// Any version of a template (a draft keeps the version it was created with).
// Only templates of the caller's organization type; others get 404.
export const getTemplateById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "id không hợp lệ" });
    }

    const template = await findTemplateById(id);
    if (
      !template ||
      template.organization_type !== req.user.organizationType
    ) {
      return res.status(404).json({ message: "Không tìm thấy mẫu bản tin" });
    }
    return res.status(200).json(toTemplateDTO(template));
  } catch (error) {
    console.error("Lỗi khi gọi getTemplateById", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
