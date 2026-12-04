import React from "react";
import { Rule, Slot } from "./DocumentParts";

// Body paragraph of the template: justified, 14pt, first line indented
// 1.27cm (720 twips), 1.5 line spacing
const bodyClass = "text-justify indent-[12.7mm] leading-[1.5]";

// Width / height of the template's radar image (11.5 x 9.9 cm)
export const IMAGE_RATIO = 115 / 99;

// Blocks of "PDIN_DONG_20260928_01h20 (Mẫu tin Trạm Ra đa).docx", in order,
// with the placeholders {1}-{28} filled from texts. Pages break only between
// blocks (spec "Ngắt trang"); spaceBeforePt is dropped at the top of a page.
// imageHeightMm: height of the radar image (its width keeps the ratio).
// imageUrl: the radar picture (blob URL), or null; imageText: shown in its
// place while there is no picture.
// signatureUrl: the author's signature picture (blob URL), or null;
// signatureText: shown in its place while there is no picture.
const radarStationStormBlocks = ({
  texts,
  signatureUrl,
  signatureText,
  imageHeightMm,
  imageUrl,
  imageText,
}) => {
  const s = (n, props) => <Slot texts={texts} n={n} {...props} />;
  const hasCommunes = Boolean(texts[21]);
  const hasProvinces = Boolean(texts[22]);

  return [
    {
      key: "heading",
      spaceBeforePt: 0,
      // Agency on the left, national motto on the right. As in the docx the
      // table is wider than the text area (10662 twips = 188.1mm) and starts
      // 744 twips (13.1mm) left of it; columns 87.5mm / 100.6mm. Lines never
      // wrap.
      node: (
        <div className="-ml-[13.1mm] grid w-[188.1mm] grid-cols-[87.5mm_100.6mm] text-center leading-[1.2] whitespace-nowrap">
          <div className="flex flex-col">
            <span className="text-[13pt]">ĐÀI KHÍ TƯỢNG THỦY VĂN BẮC BỘ</span>
            <span className="font-bold">TRẠM RA ĐA THỜI TIẾT PHA ĐIN</span>
            <Rule width="46mm" />
            <span className="mt-[6pt] text-[13pt]">Số: {s(1)}/RĐPĐ</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[13pt] font-bold">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </span>
            <span className="font-bold">Độc lập – Tự do – Hạnh phúc</span>
            <Rule width="48mm" />
            <span className="mt-[6pt] text-[13pt] italic">
              Pha Đin, ngày {s(2)} tháng {s(3)} năm {s(4)}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "title",
      spaceBeforePt: 24,
      node: (
        <h3 className="text-center font-bold uppercase">
          BẢN TIN CẢNH BÁO {s(5)} TRÊN KHU VỰC
        </h3>
      ),
    },
    {
      key: "now",
      spaceBeforePt: 14,
      node: (
        <p className={bodyClass}>
          <b>Hiện nay</b>: Lúc {s(6)}h{s(7)}’ {s(8, { optional: true })}
          {texts[8] ? " " : ""}trên sản phẩm Ra đa xác định được vùng mây gây
          mưa, mưa rào và dông cho khu vực tỉnh {s(9)}. Độ phản hồi vô tuyến cực
          đại Zmax = {s(10)}dBZ (Max tại {s(11)}). Vùng PHVT di chuyển theo
          hướng {s(12)} với tốc độ khoảng {s(13)} – {s(14)} km/h.
        </p>
      ),
    },
    {
      key: "image",
      spaceBeforePt: 6,
      // Radar image {28} with its caption. The frame keeps the template's
      // ratio; a picture of another shape fits inside it (cropping to the
      // ratio comes in step 3.5)
      node: (
        <div className="flex flex-col items-center">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Ảnh ra đa"
              className="object-contain"
              style={{
                height: `${imageHeightMm}mm`,
                width: `${imageHeightMm * IMAGE_RATIO}mm`,
              }}
            />
          ) : (
            <div
              className="flex items-center justify-center border border-dashed border-slate-400 bg-slate-50 px-[4mm] text-center font-sans text-[10pt] text-slate-500"
              style={{
                height: `${imageHeightMm}mm`,
                width: `${imageHeightMm * IMAGE_RATIO}mm`,
              }}
            >
              {imageText}
            </div>
          )}
          <p className="text-center leading-[1.5] italic">
            (Ảnh Ra đa lúc {s(15)}h{s(16)} ngày {s(17)} tháng {s(18)} năm{" "}
            {s(19)})
          </p>
        </div>
      ),
    },
    {
      key: "forecast",
      spaceBeforePt: 12,
      // May break between lines across pages (14pt x 1.5 line spacing)
      lineHeightPt: 21,
      node: (
        <p className={bodyClass}>
          <b>Dự báo 1-3h tới:</b> Những vùng PHVT này tiếp tục gây {s(20)} cho
          các xã/phường: {hasCommunes || !hasProvinces ? s(21) : null}
          {hasCommunes && hasProvinces ? "; " : ""}
          {hasProvinces ? s(22) : null} và vùng lân cận. Trong cơn dông cần đề
          phòng {s(23)}.
        </p>
      ),
    },
    {
      key: "closing",
      spaceBeforePt: 0,
      // "Đề nghị" and "Tin phát lúc" stay with the signature (spec, way 5)
      node: (
        <div className="flex flex-col">
          <p className={bodyClass}>
            <b>Đề nghị: </b>Phòng Dự báo KTTV và Đài KTTV tỉnh tiếp tục theo dõi
            và cảnh báo.
          </p>
          <p className="indent-[12.7mm] italic">
            Tin phát lúc {s(24)}h{s(25)}’
          </p>
          {/* docx table 9531 twips = 168.1mm: 90.3mm / 77.9mm */}
          <div className="mt-[14pt] grid w-[168.1mm] grid-cols-[90.3mm_77.9mm] leading-[1.2]">
            <div className="flex flex-col text-[11pt]">
              <span className="text-[12pt] font-bold italic">Nơi nhận:</span>
              <span>- Lãnh đạo Đài;</span>
              <span>- Phòng dự báo;</span>
              <span>- Các Đài KTTV tỉnh;</span>
              <span>- Lưu: RĐPĐ.</span>
            </div>
            <div className="flex flex-col items-center text-center font-bold">
              <span>Người chịu trách nhiệm</span>
              <span>ban hành bản tin</span>
              {/* Signature {26}: picture of the author's account (step 3.3);
                  a dashed box with a note while there is none */}
              {signatureUrl ? (
                <img
                  src={signatureUrl}
                  alt="Chữ ký"
                  className="my-[6pt] h-[18mm] w-[45mm] object-contain"
                />
              ) : (
                <span className="my-[6pt] flex h-[18mm] w-[45mm] items-center justify-center border border-dashed border-indigo-400 bg-indigo-50 px-[2mm] font-sans text-[9pt] font-normal text-indigo-800">
                  {signatureText}
                </span>
              )}
              {s(27)}
            </div>
          </div>
        </div>
      ),
    },
  ];
};

export default radarStationStormBlocks;
