import os from "node:os";
import path from "node:path";
import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

// Word -> PDF with LibreOffice running in the background (spec "Cần chủ dự
// án duyệt trước khi cài": LibreOffice on the Ubuntu server and dev PCs).
// SOFFICE_PATH (optional, backend/.env) overrides where soffice is found.
const DEFAULT_SOFFICE =
  process.platform === "win32"
    ? "C:\\Program Files\\LibreOffice\\program\\soffice.exe"
    : "soffice";
const sofficePath = () => process.env.SOFFICE_PATH?.trim() || DEFAULT_SOFFICE;

// The first run creates LibreOffice's profile (about 25 s), later runs take
// about 3 s. Past this limit the conversion is stopped.
export const PDF_TIMEOUT_MS = 60_000;

// Kept between runs so only the first one is slow. LibreOffice cannot run
// twice on one profile at the same time, hence the queue below.
const PROFILE_DIR = path.join(os.tmpdir(), "webgis-libreoffice-profile");

/** code: "TIMEOUT" | "NOT_INSTALLED" | "FAILED" */
export class PdfConversionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "PdfConversionError";
    this.code = code;
  }
}

// Stops soffice and the processes it started (soffice.exe starts soffice.bin)
const killTree = (child) => {
  if (process.platform === "win32") {
    execFile("taskkill", ["/pid", String(child.pid), "/T", "/F"], () => {});
  } else {
    try {
      process.kill(-child.pid, "SIGKILL"); // whole process group (detached)
    } catch {
      child.kill("SIGKILL");
    }
  }
};

// Runs soffice; resolves when it ends normally. On timeout it is killed and
// the promise rejects only once it has really ended (so the next queued run
// does not meet a half-closed LibreOffice).
const runSoffice = (args, timeoutMs) =>
  new Promise((resolve, reject) => {
    const child = spawn(sofficePath(), args, {
      stdio: "ignore",
      windowsHide: true,
      detached: process.platform !== "win32",
    });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, timeoutMs);

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(
        error.code === "ENOENT"
          ? new PdfConversionError("NOT_INSTALLED", `soffice not found: ${sofficePath()}`)
          : error,
      );
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new PdfConversionError("TIMEOUT", `soffice took over ${timeoutMs} ms`));
      } else if (code === 0) {
        resolve();
      } else {
        reject(new PdfConversionError("FAILED", `soffice exited with code ${code}`));
      }
    });
  });

const convertNow = async (docxBuffer, timeoutMs) => {
  const workDir = path.join(os.tmpdir(), `webgis-pdf-${randomUUID()}`);
  const inputPath = path.join(workDir, "bulletin.docx");
  try {
    await mkdir(workDir, { recursive: true });
    await writeFile(inputPath, docxBuffer);
    await runSoffice(
      [
        `-env:UserInstallation=${pathToFileURL(PROFILE_DIR).href}`,
        "--headless",
        "--norestore",
        "--nolockcheck",
        "--convert-to",
        "pdf",
        "--outdir",
        workDir,
        inputPath,
      ],
      timeoutMs,
    );
    try {
      return await readFile(path.join(workDir, "bulletin.pdf"));
    } catch {
      // soffice can end with code 0 without writing anything
      throw new PdfConversionError("FAILED", "soffice wrote no PDF");
    }
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
};

// One conversion at a time; the others wait their turn. The time limit
// counts from the start of each conversion, not from the wait.
let queue = Promise.resolve();

/**
 * Convert a .docx (Buffer) to PDF (Buffer). Rejects with PdfConversionError
 * (TIMEOUT, NOT_INSTALLED, FAILED) or another error.
 */
export const convertDocxToPdf = (docxBuffer, { timeoutMs = PDF_TIMEOUT_MS } = {}) => {
  const job = queue.then(() => convertNow(docxBuffer, timeoutMs));
  queue = job.catch(() => {}); // a failed job must not block the next ones
  return job;
};
