import { NextResponse } from "next/server";
import { readBody, route } from "@/lib/api";
import { extractBiomedicalNer } from "@/lib/ml";

export const POST = route(async (request) => {
  const body = await readBody(request);
  const text = typeof body.text === "string" ? body.text : "";

  const result = await extractBiomedicalNer(text);

  return NextResponse.json(result);
});
