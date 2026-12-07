import React from "react";
import { Rule, Slot } from "./DocumentParts";

// Line heights as Word / LibreOffice lay out Times New Roman (checked
// against the PDF on 07/12/2026): single spacing is 1.15 x the font size,
// "1.5 lines" is 1.5 x that (14pt -> 24.15pt). Empty paragraphs of the docx
// are kept as boxes of their line height (11pt -> 12.65pt, 13pt -> 14.95pt).
export const BODY_LINE_PT = 24.15;

// Body paragraph of the template: justified, 14pt, first line indented
// 1.27cm (720 twips), 1.5 line spacing
const bodyClass = "text-justify indent-[12.7mm] leading-[24.15pt]";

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
      // An empty 11pt paragraph, then agency on the left and national motto
      // on the right. As in the docx the table is wider than the text area
      // (10662 twips = 188.1mm), starts 744 twips (13.1mm) left of it, has
      // columns 87.5mm / 100.6mm and a row at least 1417 twips (25mm) tall.
      // Each docx paragraph is one line (never wraps); the rules sit in
      // their own (empty) paragraphs.
      node: (
        <div className="pt-[12.65pt]">
          <div className="-ml-[13.1mm] grid min-h-[25mm] w-[188.1mm] grid-cols-[87.5mm_100.6mm] text-center text-[13pt] whitespace-nowrap">
            <div className="flex flex-col">
              <span>ĐÀI KHÍ TƯỢNG THỦY VĂN BẮC BỘ</span>
              <span className="text-[14pt] font-bold">
                TRẠM RA ĐA THỜI TIẾT PHA ĐIN
              </span>
              <div className="h-[14.95pt]">
                <Rule width="46mm" offset="0.88mm" />
              </div>
              <span>Số: {s(1)}/RĐPĐ</span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </span>
              <span className="font-bold">Độc lập – Tự do – Hạnh phúc</span>
              <div className="h-[12.65pt]">
                <Rule width="48mm" offset="0.44mm" />
              </div>
              <div className="h-[12.65pt]" />
              <span className="italic">
                Pha Đin, ngày {s(2)} tháng {s(3)} năm {s(4)}
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "title",
      spaceBeforePt: 12.65, // empty 11pt paragraph
      node: (
        <h3 className="text-center font-bold uppercase">
          BẢN TIN CẢNH BÁO {s(5)} TRÊN KHU VỰC
        </h3>
      ),
    },
    {
      key: "now",
      spaceBeforePt: 14.95, // empty 13pt paragraph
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
      spaceBeforePt: 0, // the image paragraph follows directly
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
          <p className="text-center leading-[24.15pt] italic">
            (Ảnh Ra đa lúc {s(15)}h{s(16)} ngày {s(17)} tháng {s(18)} năm{" "}
            {s(19)})
          </p>
        </div>
      ),
    },
    {
      key: "forecast",
      spaceBeforePt: 12,
      // May break between lines across pages
      lineHeightPt: BODY_LINE_PT,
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
          {/* Empty 11pt paragraph, then the docx table 9531 twips =
              168.1mm: 90.3mm / 77.9mm */}
          <div className="mt-[12.65pt] grid w-[168.1mm] grid-cols-[90.3mm_77.9mm]">
            <div className="flex flex-col text-[11pt]">
              <div className="h-[13.8pt]" />
              <span className="text-[12pt] font-bold italic">Nơi nhận:</span>
              <span>- Lãnh đạo Đài;</span>
              <span>- Phòng dự báo;</span>
              <span>- Các Đài KTTV tỉnh;</span>
              <span>- Lưu: RĐPĐ.</span>
            </div>
            <div className="flex flex-col items-center text-center font-bold">
              <span>Người chịu trách nhiệm</span>
              <span>ban hành bản tin</span>
              <div className="h-[16.1pt]" />
              {/* Signature {26}: picture of the author's account (step 3.3);
                  a dashed box with a note while there is none */}
              {signatureUrl ? (
                <img
                  src={signatureUrl}
                  alt="Chữ ký"
                  className="h-[18mm] w-[45mm] object-contain"
                />
              ) : (
                <span className="flex h-[18mm] w-[45mm] items-center justify-center border border-dashed border-indigo-400 bg-indigo-50 px-[2mm] font-sans text-[9pt] font-normal text-indigo-800">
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
