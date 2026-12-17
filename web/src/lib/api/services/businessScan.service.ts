import { apiClient } from "../client";

// The public link inside a business's "scan to subscribe" QR code (GET /businesses/:id/scan-code).
// Only the owner of the business may ask for it.
export async function fetchBusinessScanUrl(businessId: string): Promise<string> {
  const result = await apiClient.get<{ url: string }>(`/businesses/${encodeURIComponent(businessId)}/scan-code`);
  if (!result.success || !result.data?.url) throw new Error(result.error ?? "Could not load your QR link");
  return result.data.url;
}
