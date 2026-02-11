import { NextRequest, NextResponse } from "next/server";
import { parse } from "node-html-parser";

type ParsedMetadata = {
  title: string;
  description: string;
  imageUrl: string;
};

const EMPTY_METADATA: ParsedMetadata = {
  title: "",
  description: "",
  imageUrl: "",
};

const toAbsoluteUrl = (value: string, baseUrl: string): string => {
  if (!value) return "";
  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return value;
  }
};

const inferTitleFromUrl = (sourceUrl: string): string => {
  try {
    const parsed = new URL(sourceUrl);
    const segments = parsed.pathname
      .split("/")
      .map((segment) => segment.trim())
      .filter(Boolean)
      .filter((segment) => !segment.startsWith("@"));

    const lastSegment = segments[segments.length - 1] || "";
    const fromPath = decodeURIComponent(lastSegment).replace(/[-_]+/g, " ").trim();
    if (fromPath.length >= 3) return fromPath;

    const host = parsed.hostname.replace(/^www\./, "").trim();
    return host ? `${host} 링크` : "링크 콘텐츠";
  } catch {
    return "링크 콘텐츠";
  }
};

const inferDescriptionFromUrl = (sourceUrl: string): string => {
  try {
    const host = new URL(sourceUrl).hostname.replace(/^www\./, "").trim();
    return host ? `${host}에서 가져온 콘텐츠` : "링크에서 가져온 콘텐츠";
  } catch {
    return "링크에서 가져온 콘텐츠";
  }
};

const inferImageFromUrl = (sourceUrl: string): string => {
  try {
    const host = new URL(sourceUrl).hostname;
    return host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=256` : "";
  } catch {
    return "";
  }
};

const fetchHtml = async (targetUrl: string): Promise<{ html: string; status: number }> => {
  const response = await fetch(targetUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
      "Cache-Control": "no-cache",
      "Pragma": "no-cache",
    },
    cache: "no-store",
    redirect: "follow",
  });

  let html = "";
  try {
    html = await response.text();
  } catch {
    html = "";
  }

  return {
    html,
    status: response.status,
  };
};

const parseMetadataFromHtml = (html: string, sourceUrl: string): ParsedMetadata => {
  if (!html) return { ...EMPTY_METADATA };

  const root = parse(html);
  const pickMeta = (...keys: string[]): string => {
    for (const key of keys) {
      const meta =
        root.querySelector(`meta[property="${key}"]`) ||
        root.querySelector(`meta[name="${key}"]`) ||
        root.querySelector(`meta[itemprop="${key}"]`);
      const content = meta?.getAttribute("content")?.trim();
      if (content) return content;
    }
    return "";
  };

  let title =
    pickMeta("og:title", "twitter:title", "title", "name", "headline") ||
    root.querySelector("title")?.text?.trim() ||
    "";
  let description = pickMeta("og:description", "twitter:description", "description") || "";
  let imageUrl =
    pickMeta(
      "og:image",
      "og:image:url",
      "og:image:secure_url",
      "twitter:image",
      "twitter:image:src",
      "image",
      "thumbnail",
      "thumbnailUrl",
    ) ||
    root.querySelector("link[rel='image_src']")?.getAttribute("href")?.trim() ||
    "";

  if (!imageUrl) {
    const images = root.querySelectorAll("img");
    for (const img of images) {
      const src = img.getAttribute("src")?.trim();
      const width = parseInt(img.getAttribute("width") || "0", 10);
      if (!src) continue;
      if (src.includes("thumb") || src.includes("cover") || src.includes("large") || width > 220) {
        imageUrl = src;
        break;
      }
    }
  }

  const scripts = root.querySelectorAll("script[type='application/ld+json']");
  for (const script of scripts) {
    const raw = script.textContent?.trim();
    if (!raw) continue;

    try {
      const parsed = JSON.parse(raw) as unknown;
      const nodes = Array.isArray(parsed)
        ? parsed
        : typeof parsed === "object" && parsed && "@graph" in (parsed as Record<string, unknown>)
          ? (((parsed as Record<string, unknown>)["@graph"] as unknown[]) || [])
          : [parsed];

      for (const node of nodes) {
        if (!node || typeof node !== "object") continue;
        const value = node as Record<string, unknown>;

        if (!title) {
          const candidate = [value.headline, value.name].find((item) => typeof item === "string" && item.trim());
          if (typeof candidate === "string") title = candidate.trim();
        }

        if (!description && typeof value.description === "string") {
          description = value.description.trim();
        }

        if (!imageUrl) {
          const image = value.image ?? value.thumbnailUrl;
          if (typeof image === "string") {
            imageUrl = image;
          } else if (Array.isArray(image)) {
            const first = image.find((item) => typeof item === "string");
            if (typeof first === "string") imageUrl = first;
          } else if (image && typeof image === "object") {
            const imageUrlValue = (image as Record<string, unknown>).url;
            if (typeof imageUrlValue === "string") imageUrl = imageUrlValue;
          }
        }
      }
    } catch {
      continue;
    }
  }

  title = title.replace(/\s+/g, " ").trim();
  description = description.replace(/\s+/g, " ").trim();
  imageUrl = toAbsoluteUrl(imageUrl, sourceUrl);

  return {
    title,
    description,
    imageUrl,
  };
};

const fetchOEmbedMetadata = async (sourceUrl: string): Promise<ParsedMetadata> => {
  try {
    const host = new URL(sourceUrl).hostname.toLowerCase();

    if (host.includes("youtube.com") || host.includes("youtu.be")) {
      const response = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(sourceUrl)}&format=json`, {
        cache: "no-store",
      });
      if (!response.ok) return { ...EMPTY_METADATA };

      const data = (await response.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };

      return {
        title: data.title?.trim() || "",
        description: data.author_name?.trim() || "",
        imageUrl: data.thumbnail_url?.trim() || "",
      };
    }

    if (host.includes("twitter.com") || host.includes("x.com")) {
      const response = await fetch(`https://publish.twitter.com/oembed?url=${encodeURIComponent(sourceUrl)}&omit_script=1`, {
        cache: "no-store",
      });
      if (!response.ok) return { ...EMPTY_METADATA };

      const data = (await response.json()) as {
        author_name?: string;
      };

      return {
        title: data.author_name ? `${data.author_name} 게시물` : "",
        description: "",
        imageUrl: "",
      };
    }

    return { ...EMPTY_METADATA };
  } catch {
    return { ...EMPTY_METADATA };
  }
};

const fetchNoEmbedMetadata = async (sourceUrl: string): Promise<ParsedMetadata> => {
  try {
    const response = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(sourceUrl)}`, {
      cache: "no-store",
    });
    if (!response.ok) return { ...EMPTY_METADATA };

    const data = (await response.json()) as {
      title?: string;
      author_name?: string;
      provider_name?: string;
      thumbnail_url?: string;
    };

    return {
      title: data.title?.trim() || "",
      description: data.author_name?.trim() || data.provider_name?.trim() || "",
      imageUrl: data.thumbnail_url?.trim() || "",
    };
  } catch {
    return { ...EMPTY_METADATA };
  }
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url")?.trim();

  if (!rawUrl) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  let url: string;
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    url = new URL(normalized).toString();
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  try {
    const primary = await fetchHtml(url);
    let metadata = parseMetadataFromHtml(primary.html, url);

    if (!metadata.title || !metadata.description || !metadata.imageUrl) {
      const [oEmbedFallback, noEmbedFallback] = await Promise.all([
        fetchOEmbedMetadata(url),
        fetchNoEmbedMetadata(url),
      ]);

      metadata = {
        title: metadata.title || oEmbedFallback.title || noEmbedFallback.title,
        description: metadata.description || oEmbedFallback.description || noEmbedFallback.description,
        imageUrl: metadata.imageUrl || oEmbedFallback.imageUrl || noEmbedFallback.imageUrl,
      };
    }

    metadata = {
      title: metadata.title || inferTitleFromUrl(url),
      description: metadata.description || inferDescriptionFromUrl(url),
      imageUrl: metadata.imageUrl || inferImageFromUrl(url),
    };

    if (!primary.html || primary.status >= 400) {
      console.warn(`Metadata fetch status ${primary.status} for ${url}`);
    }

    return NextResponse.json({
      title: metadata.title,
      description: metadata.description,
      imageUrl: metadata.imageUrl,
    });
  } catch (error: unknown) {
    console.error("Metadata extraction error:", error);
    // Return empty success instead of 500 to prevent client crash
    return NextResponse.json({ 
      title: "", 
      description: "", 
      imageUrl: "",
      error: "Could not reach site" 
    });
  }
}
