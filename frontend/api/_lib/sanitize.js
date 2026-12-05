import sanitizeHtml from "sanitize-html";

const hexOrRgb = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^[a-z]+$/i];

export const cleanHtml = (html) =>
  sanitizeHtml(typeof html === "string" ? html : "", {
    allowedTags: ["p", "br", "div", "span", "font", "strong", "b", "em", "i", "u", "s", "strike", "h2", "h3", "blockquote", "ul", "ol", "li", "a", "hr"],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      font: ["color", "size"],
      "*": ["style"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedStyles: {
      "*": {
        color: hexOrRgb,
        "background-color": hexOrRgb,
        "text-align": [/^(left|right|center|justify)$/],
        "font-size": [/^\d+(\.\d+)?(px|em|rem|%)$/],
      },
    },
    transformTags: {
      a: (tag, attribs) => ({ tagName: tag, attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer" } }),
    },
  });

const ALLOWED_HOST = /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\//i;

// Only accept media that was uploaded to Vercel Blob.
export const blobUrl = (value) => (typeof value === "string" && ALLOWED_HOST.test(value) ? value : null);

export function cleanMedia(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 30).flatMap((item) => {
    const url = blobUrl(item?.url);
    const type = ["image", "video", "audio"].includes(item?.type) ? item.type : null;
    return url && type ? [{ type, url, name: String(item.name || "").slice(0, 200) }] : [];
  });
}

export const slugify = (title) =>
  String(title).toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "post";
