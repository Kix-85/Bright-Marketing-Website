import { handleUpload } from "@vercel/blob/client";
import { isAdmin } from "../_lib/auth.js";

// Issues short-lived tokens so the browser uploads straight to Vercel Blob
// (bypasses the 4.5 MB serverless body limit, so video/audio work).
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method not allowed." });
  }
  try {
    const json = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async () => {
        if (!isAdmin(req)) throw new Error("Unauthorized");
        return {
          allowedContentTypes: ["image/*", "video/*", "audio/*"],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return res.status(200).json(json);
  } catch (error) {
    return res.status(400).json({ message: error.message === "Unauthorized" ? "Unauthorized." : "Upload failed." });
  }
}
