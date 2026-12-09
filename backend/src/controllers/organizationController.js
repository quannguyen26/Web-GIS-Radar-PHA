import { canAccessOrganization } from "../middleware/authMiddleware.js";
import {
  findBulletinStart,
  setBulletinStart,
} from "../services/organizationService.js";

// Highest start number accepted (a sanity limit against typing mistakes)
const MAX_START_NUMBER = 99999;

// Organization id from the URL, or null when it is not a positive integer
const organizationIdOf = (req) => {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /api/organizations/:id/bulletin-start  { startYear, startNumber }
export const getBulletinStart = async (req, res) => {
  try {
    const id = organizationIdOf(req);
    // Another organization answers 404 too, so ids cannot be probed
    if (!id || !canAccessOrganization(req.user, id)) {
      return res.status(404).json({ message: "Không tìm thấy đơn vị" });
    }
    const start = await findBulletinStart(id);
    if (!start) {
      return res.status(404).json({ message: "Không tìm thấy đơn vị" });
    }
    return res.status(200).json(start);
  } catch (error) {
    console.error("Lỗi khi gọi getBulletinStart", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// PUT /api/organizations/:id/bulletin-start  body { year, startNumber }
export const updateBulletinStart = async (req, res) => {
  try {
    const id = organizationIdOf(req);
    if (!id || !canAccessOrganization(req.user, id)) {
      return res.status(404).json({ message: "Không tìm thấy đơn vị" });
    }
    const { year, startNumber } = req.body ?? {};
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({ message: "Năm không hợp lệ" });
    }
    if (
      !Number.isInteger(startNumber) ||
      startNumber < 1 ||
      startNumber > MAX_START_NUMBER
    ) {
      return res.status(400).json({
        message: `Số khởi đầu phải là số nguyên từ 1 đến ${MAX_START_NUMBER}`,
      });
    }

    const { result, max } = await setBulletinStart(id, year, startNumber);
    if (result === "notFound") {
      return res.status(404).json({ message: "Không tìm thấy đơn vị" });
    }
    if (result === "tooLow") {
      return res.status(409).json({
        message: `Số khởi đầu phải lớn hơn ${max + 1}, vì năm ${year} đã ban hành tới số ${max}`,
      });
    }
    return res.status(200).json({ startYear: year, startNumber });
  } catch (error) {
    console.error("Lỗi khi gọi updateBulletinStart", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
