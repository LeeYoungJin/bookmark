import { type SocialItem } from "./types";

export type SourceType = "twitter" | "youtube" | "instagram" | "threads" | "facebook" | "etc";

export const normalizeUrl = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (/^[\w.-]+\.[a-z]{2,}(?:[/:?#]|$)/i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return trimmed;
};

export const detectSource = (url: string): SourceType => {
  const lowerUrl = normalizeUrl(url).toLowerCase();
  if (lowerUrl.includes("twitter.com") || lowerUrl.includes("x.com")) return "twitter";
  if (lowerUrl.includes("youtube.com") || lowerUrl.includes("youtu.be")) return "youtube";
  if (lowerUrl.includes("instagram.com")) return "instagram";
  if (lowerUrl.includes("threads.com")) return "threads";
  if (lowerUrl.includes("facebook.com")) return "facebook";
  return "etc";
};

export const fetchMetadata = async (url: string): Promise<Partial<SocialItem>> => {
  try {
    const normalizedUrl = normalizeUrl(url);
    if (!normalizedUrl) return {};

    let parsed: URL;
    try {
      parsed = new URL(normalizedUrl);
    } catch {
      return {};
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return {};
    }

    // Call our internal API route to fetch metadata server-side
    const response = await fetch(
      `/api/metadata?url=${encodeURIComponent(normalizedUrl)}&_ts=${Date.now()}`,
      { cache: "no-store" },
    );
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("Failed to fetch metadata:", error);
    return {};
  }
};
