import { NextResponse } from "next/server";
import { jsonError } from "@/lib/access";
import { route } from "@/lib/api";
import { triageChestXRay } from "@/lib/ml";

export const POST = route(async (request) => {
  const contentType = request.headers.get("content-type") || "";

  let imageBuffer: Buffer | Blob | null = null;

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");

    if (file && typeof file === "object" && "arrayBuffer" in file) {
      const arrayBuffer = await (file as File).arrayBuffer();
      imageBuffer = Buffer.from(arrayBuffer);
    }
  } else {
    // JSON with base64
    try {
      const body = await request.json();
      if (typeof body.image === "string" && body.image.trim()) {
        const cleanBase64 = body.image.replace(/^data:image\/[a-z]+;base64,/, "");
        imageBuffer = Buffer.from(cleanBase64, "base64");
      }
    } catch {
      // not JSON or body error
    }
  }

  if (!imageBuffer) {
    return jsonError("Please provide an image file (multipart/form-data with 'file' field or JSON with base64 'image').", 400);
  }

  const result = await triageChestXRay(imageBuffer);

  return NextResponse.json(result);
});
