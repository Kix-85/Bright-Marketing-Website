import { handleUpload } from "@vercel/blob/client";
import { isAdmin, isSameOrigin, setSecurityHeaders } from "../_lib/auth.js";

// Explicitly exclude SVG and active content types to prevent stored XSS.
const ALLOWED_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/mp4",
  "audio/webm",
];

// Issues short-lived tokens so the browser uploads straight to Vercel Blob
// (bypasses the 4.5 MB serverless body limit, so video/audio work).
export default async function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method not allowed." });
  }
  try {
    const json = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async () => {
        if (!isAdmin(req) || !isSameOrigin(req)) throw new Error("Unauthorized");
        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return res.status(200).json(json);
  } catch (error) {
    return res.status(error.message === "Unauthorized" ? 401 : 400).json({
      message: error.message === "Unauthorized" ? "Unauthorized." : "Upload failed.",
    });
  }
}
