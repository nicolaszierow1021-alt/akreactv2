function isAuthorized(request: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7);
  try {
    const decoded = atob(token);
    return decoded.startsWith("admin:");
  } catch {
    return false;
  }
}

const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
};

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function extractJsonLdObjects(html: string): any[] {
  const results: any[] = [];
  const regex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (Array.isArray(parsed)) {
        results.push(...parsed);
      } else if (parsed && Array.isArray(parsed["@graph"])) {
        results.push(...parsed["@graph"]);
      } else if (parsed) {
        results.push(parsed);
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return results;
}

function extractMeta(html: string, key: string): string {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`, "i"),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return decodeHtmlEntities(m[1].trim());
  }
  return "";
}

function extractDirectDownloadUrl(dlHtml: string): string {
  // 1. Direct .apk or known file hosts in <a href="...">
  const hrefRegex = /<a[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRegex.exec(dlHtml)) !== null) {
    const href = decodeHtmlEntities(m[1].trim());
    const lower = href.toLowerCase();
    if (
      lower.includes(".apk") ||
      lower.includes("cloud.androforever.com") ||
      lower.includes("mediafire.com/file") ||
      lower.includes("mega.nz/") ||
      lower.includes("drive.google.com/") ||
      lower.includes("pixeldrain.com/") ||
      lower.includes("1fichier.com/")
    ) {
      return href;
    }
  }

  // 2. Fallback: raw URL in JS/HTML
  const rawMatch = dlHtml.match(
    /https?:\/\/[^\s"'<>]+(?:\.apk|mediafire\.com\/file[^\s"'<>]*|mega\.nz\/[^\s"'<>]*|drive\.google\.com\/[^\s"'<>]*)/i
  );
  return rawMatch ? decodeHtmlEntities(rawMatch[0]) : "";
}

export async function onRequestPost(context: any) {
  const { request } = context;

  if (!isAuthorized(request)) {
    return new Response(JSON.stringify({ error: "No autorizado" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }

  try {
    const body = await request.json();
    const rawUrl = (body?.url || "").trim();

    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
      return new Response(
        JSON.stringify({ error: "Ingresa una URL válida (https://...)" }),
        { status: 400, headers: { "content-type": "application/json" } }
      );
    }

    const parsedUrl = new URL(rawUrl);
    const host = parsedUrl.hostname.toLowerCase();
    const isAndroForever = host.includes("androforever.com");
    const isAdescargar = host.includes("adescargar.net") || host.includes("adescargar.online");

    if (!isAndroForever && !isAdescargar) {
      return new Response(
        JSON.stringify({
          error: "Solo se admiten enlaces de androforever.com o adescargar.net",
        }),
        { status: 400, headers: { "content-type": "application/json" } }
      );
    }

    const res = await fetch(rawUrl, { headers: FETCH_HEADERS });
    if (!res.ok) {
      throw new Error(`No se pudo cargar la página (HTTP ${res.status})`);
    }
    const html = await res.text();
    const jsonLd = extractJsonLdObjects(html);

    const softwareApp = jsonLd.find((x) => x?.["@type"] === "SoftwareApplication");
    const breadcrumb = jsonLd.find((x) => x?.["@type"] === "BreadcrumbList");

    // Title
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const rawTitle =
      softwareApp?.name ||
      (h1Match ? stripTags(h1Match[1]) : "") ||
      extractMeta(html, "og:title");
    const title = rawTitle
      .replace(/^(?:Descargar|ᐅ)\s+/i, "")
      .replace(/\s+(?:APK|MOD).*$/i, "")
      .trim() || rawTitle;

    // Icon
    const iconUrl =
      (typeof softwareApp?.image === "string" ? softwareApp.image : softwareApp?.image?.url) ||
      extractMeta(html, "og:image") ||
      "";

    // Version
    const rawVersion =
      softwareApp?.softwareVersion ||
      html.match(/(?:Versi[oó]n|Version)\s*[:<][^0-9]*([0-9]+(?:\.[0-9]+)+)/i)?.[1] ||
      html.match(/\bv([0-9]+(?:\.[0-9]+)+)\b/i)?.[1] ||
      "1.0.0";
    const version = String(rawVersion).replace(/\s*\(.*?\)\s*/g, "").trim();

    // Size
    const sizeMatch =
      softwareApp?.fileSize ||
      html.match(/(?:Tama[nñ]o|Peso|Size)[\s\S]{0,60}?(\d+(?:[.,]\d+)?\s*(?:MB|GB))/i)?.[1] ||
      html.match(/\b(\d+(?:[.,]\d+)?\s*(?:MB|GB))\b/i)?.[1] ||
      "";
    const size = String(sizeMatch).replace(",", ".").toUpperCase().trim();

    // Publisher
    const publisherMatch = html.match(
      /(?:Desarrollador|Developer|Publisher|Creador|Autor)\s*(?:<[^>]+>|\s|:)+([^<\n]{2,50})/i
    );
    const publisher = publisherMatch
      ? stripTags(publisherMatch[1])
      : "Desconocido";

    // Category & Subcategory
    let category = "Aplicaciones";
    let subcategory = "";
    if (breadcrumb?.itemListElement && Array.isArray(breadcrumb.itemListElement)) {
      const names = breadcrumb.itemListElement
        .map((el: any) => el?.name)
        .filter(Boolean);
      if (names.some((n: string) => /juegos/i.test(n))) {
        category = "Juegos";
      }
      if (names.length >= 2) {
        subcategory = names[names.length - 1];
      }
    } else if (/\/juegos\//i.test(html)) {
      category = "Juegos";
    }

    // Rating
    const ratingVal = Number(softwareApp?.aggregateRating?.ratingValue);
    const rating = !Number.isNaN(ratingVal) && ratingVal > 0 ? ratingVal : 4.5;

    // Mod Type & Badge
    const fullTextHint = `${rawTitle} ${softwareApp?.softwareVersion || ""}`.toLowerCase();
    const isPremium = fullTextHint.includes("premium") || fullTextHint.includes("pro");
    const isMod = fullTextHint.includes("mod") || fullTextHint.includes("ilimitado");
    const modType = isPremium ? "Premium" : isMod ? "MOD" : "";
    const badgeType = isPremium ? "PREMIUM" : isMod ? "MOD" : "";

    // Description
    const metaDesc = extractMeta(html, "description") || extractMeta(html, "og:description");
    const pMatches = [...html.matchAll(/<p[^>]*>([\s\S]{40,600}?)<\/p>/gi)]
      .map((m) => stripTags(m[1]))
      .filter((t) => t && !t.toLowerCase().includes("cookie") && !t.toLowerCase().includes("telegram"));
    const description = pMatches.slice(0, 3).join("\n\n") || metaDesc || "";

    // Screenshots
    let screenshots: string[] = [];
    if (Array.isArray(softwareApp?.screenshot)) {
      screenshots = softwareApp.screenshot
        .map((s: any) => (typeof s === "string" ? s : s?.url))
        .filter(Boolean);
    }
    if (screenshots.length === 0) {
      const imgMatches = [...html.matchAll(/(?:src|data-src|data-lazy-src)=["'](https?:\/\/[^"']+wp-content\/uploads\/[^"']+)["']/gi)]
        .map((m) => decodeHtmlEntities(m[1]))
        .filter(
          (u) =>
            !u.includes("-150x150") &&
            !u.includes("-100x100") &&
            !u.includes("avatar") &&
            !u.includes("logo") &&
            u !== iconUrl
        );
      screenshots = [...new Set(imgMatches)].slice(0, 6);
    }

    // Direct Download Link
    let downloadPageUrl = "";
    if (isAndroForever) {
      const dlLinkMatch = html.match(/href=["'](https?:\/\/androforever\.com\/[^"']*\/download\/?)["']/i);
      downloadPageUrl = dlLinkMatch
        ? dlLinkMatch[1]
        : `${rawUrl.replace(/\/$/, "")}/download/`;
    } else if (isAdescargar) {
      const dlLinkMatch = html.match(/href=["'](https?:\/\/adescargar\.(?:net|online)\/[^"']*\/download\/\d+\/?)["']/i);
      downloadPageUrl = dlLinkMatch
        ? dlLinkMatch[1]
        : `${rawUrl.replace(/\/$/, "")}/download/0/`;
    }

    let directDownloadUrl = "";
    if (downloadPageUrl) {
      try {
        const dlRes = await fetch(downloadPageUrl, { headers: FETCH_HEADERS });
        if (dlRes.ok) {
          const dlHtml = await dlRes.text();
          directDownloadUrl = extractDirectDownloadUrl(dlHtml);
        }
      } catch {
        // Fallback to downloadPageUrl if direct fetch fails
      }
    }

    return new Response(
      JSON.stringify({
        title,
        publisher,
        category,
        subcategory,
        description,
        version,
        size,
        rating,
        modType,
        badgeType,
        iconUrl,
        screenshots,
        downloadLinks: [
          {
            name: title || "APK",
            description: modType || "Original",
            size,
            url: directDownloadUrl || downloadPageUrl,
          },
        ],
      }),
      { headers: { "content-type": "application/json" } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message || "Error al hacer scraping" }),
      { status: 500, headers: { "content-type": "application/json" } }
    );
  }
}
