import { API_BASE_URL } from "./constants";

// Latest timestamps of a radar product (oldest first), from GET /api/time,
// the map's SSE stream: resolves to the first list sent, then closes the
// stream. Rejects after timeoutMs (if given) or when signal aborts.
export const fetchProductTimes = (product, { timeoutMs, signal } = {}) =>
  new Promise((resolve, reject) => {
    const source = new EventSource(`${API_BASE_URL}/time?product=${product}`);
    let timer = null;
    const finish = (error, times) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", handleAbort);
      source.close();
      if (error) reject(error);
      else resolve(times);
    };
    const handleAbort = () => finish(new Error("Đã hủy"));

    if (signal?.aborted) return finish(new Error("Đã hủy"));
    signal?.addEventListener("abort", handleAbort);
    if (timeoutMs) {
      timer = setTimeout(
        () => finish(new Error("Không lấy được mốc thời gian")),
        timeoutMs,
      );
    }
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.timestamps) finish(null, data.timestamps);
      } catch (error) {
        console.error("Lỗi đọc mốc thời gian", error);
      }
    };
  });
