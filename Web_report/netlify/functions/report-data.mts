import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";
import { gunzipSync } from "node:zlib";

const BLOB_KEY = "latest-v3-storage";
const MAX_PAYLOAD_BYTES = 15_000_000;

interface ReportPayload {
  meta: {
    generatedAt?: string;
    updatedAt?: string;
    sources?: Array<{ file: string; sizeBytes?: number; rows?: number }>;
    rowCount: number;
    dateMin?: string | null;
    dateMax?: string | null;
    totals?: {
      sales: number;
      qty: number;
      cogs: number;
      gp: number;
      gmPct: number;
    };
    bulkOutliers?: {
      thresholdQty: number;
      rowCount: number;
      sales: number;
      qty: number;
    };
  };
  lookups: {
    sites: string[];
    stores: string[];
    regions: string[];
    channels: string[];
    subcats: string[];
    brands: string[];
    orderTypes: string[];
    skus: string[];
  };
  siteDirectory: Record<string, unknown>;
  rows?: unknown[][];
  salesCube?: unknown[][];
  salesDaily?: unknown[][];
  schemaVersion?: number;
  taxonomy?: unknown;
  inventory?: {
    meta?: {
      rowCount?: number;
      snapshotDate?: string;
    };
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

function checkAuth(req: Request): { ok: boolean; authRequired: boolean } {
  const configuredKey = (Netlify.env.get("UPDATE_DATA_KEY") || "").trim();
  if (!configuredKey) return { ok: true, authRequired: false };
  const supplied = (req.headers.get("x-update-key") || "").trim();
  return { ok: supplied === configuredKey, authRequired: true };
}

function getReportStore(context: Context) {
  const siteId = (Netlify.env.get("NETLIFY_SITE_ID") || context.site?.id || "").trim();
  const token = (Netlify.env.get("NETLIFY_AUTH_TOKEN") || "").trim();
  if (siteId && token) {
    return getStore({ name: "cyberpulse-bi-data", siteID: siteId, token });
  }
  return getStore({ name: "cyberpulse-bi-data", consistency: "strong" });
}

function validatePayload(data: unknown): { valid: boolean; error?: string } {
  if (!data || typeof data !== "object") {
    return { valid: false, error: "Payload không hợp lệ." };
  }
  const obj = data as Partial<ReportPayload>;
  const hasCube = Array.isArray(obj.salesCube) && obj.salesCube.length > 0;
  const hasRows = Array.isArray(obj.rows) && obj.rows.length > 0;
  if (!obj.meta || !obj.lookups || (!hasCube && !hasRows)) {
    return { valid: false, error: "Thiếu dữ liệu báo cáo (meta, lookups, salesCube/rows)." };
  }
  return { valid: true };
}

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const store = getReportStore(context);
  const authRequired = Boolean((Netlify.env.get("UPDATE_DATA_KEY") || "").trim());

  if (req.method === "GET") {
    try {
      if (url.searchParams.get("meta") === "1") {
        const metaEntry = await store.getMetadata(BLOB_KEY, { consistency: "strong" });
        return jsonResponse({
          ok: true,
          cloudAvailable: true,
          exists: metaEntry !== null,
          authRequired,
          metadata: metaEntry ? metaEntry.metadata : null,
        });
      }

      const entry = await store.getWithMetadata(BLOB_KEY, { type: "text", consistency: "strong" });
      if (entry === null) {
        return jsonResponse(
          { exists: false, authRequired, message: "Chưa có dữ liệu cloud, dùng dữ liệu gốc." },
          404
        );
      }

      const meta = (entry.metadata || {}) as Record<string, string | number>;
      return new Response(entry.data as string, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "X-Data-Source": "netlify-blobs",
          "X-Data-Updated-At": String(meta.updatedAt || ""),
          "X-Auth-Required": authRequired ? "1" : "0",
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: `Lỗi đọc dữ liệu cloud: ${msg}` }, 500);
    }
  }

  if (req.method === "POST") {
    const auth = checkAuth(req);
    if (!auth.ok) {
      return jsonResponse(
        { ok: false, authRequired: true, error: "Mã bảo vệ (Passcode) không đúng hoặc chưa nhập." },
        401
      );
    }

    try {
      const contentEncoding = (req.headers.get("content-encoding") || "").toLowerCase();
      let rawText = "";
      if (contentEncoding === "gzip") {
        const ab = await req.arrayBuffer();
        if (!ab || ab.byteLength === 0) return jsonResponse({ ok: false, error: "Body trống." }, 400);
        rawText = gunzipSync(Buffer.from(ab)).toString("utf-8");
      } else {
        rawText = await req.text();
      }
      if (!rawText) return jsonResponse({ ok: false, error: "Body trống." }, 400);
      if (new TextEncoder().encode(rawText).byteLength > MAX_PAYLOAD_BYTES) {
        return jsonResponse({ ok: false, error: "File dữ liệu sau xử lý vượt quá giới hạn 15 MB." }, 413);
      }

      const parsed = JSON.parse(rawText) as ReportPayload;
      const check = validatePayload(parsed);
      if (!check.valid) return jsonResponse({ ok: false, error: check.error }, 400);

      parsed.meta.updatedAt = new Date().toISOString();
      const sourceNames = (parsed.meta.sources || []).map((s) => s.file).join(", ");
      const metadata = {
        updatedAt: parsed.meta.updatedAt,
        rowCount: parsed.meta.rowCount,
        inventoryRows: parsed.inventory?.meta?.rowCount || 0,
        snapshotDate: parsed.inventory?.meta?.snapshotDate || "",
        dateMin: parsed.meta.dateMin || "",
        dateMax: parsed.meta.dateMax || "",
        sources: sourceNames || "Uploaded Excel",
        totalSales: Math.round(parsed.meta.totals?.sales || 0),
        totalQty: Math.round(parsed.meta.totals?.qty || 0),
      };

      await store.set(BLOB_KEY, JSON.stringify(parsed), { metadata });
      return jsonResponse({ ok: true, source: "netlify-blobs", metadata });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: `Lỗi lưu dữ liệu cloud: ${msg}` }, 500);
    }
  }

  if (req.method === "DELETE") {
    const auth = checkAuth(req);
    if (!auth.ok) {
      return jsonResponse(
        { ok: false, authRequired: true, error: "Mã bảo vệ (Passcode) không đúng hoặc chưa nhập." },
        401
      );
    }
    try {
      await store.delete(BLOB_KEY);
      return jsonResponse({ ok: true, reverted: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: `Lỗi khôi phục dữ liệu: ${msg}` }, 500);
    }
  }

  return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
};

export const config: Config = {
  path: "/api/report-data",
  method: ["GET", "POST", "DELETE"],
};
