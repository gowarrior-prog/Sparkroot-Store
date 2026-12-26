import { NextResponse } from "next/server";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
import { createSupabaseAdminClient, SPARK_BUCKET } from "@/lib/supabase";
import { requireAdmin } from "@/lib/authGuard";

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const supabase = createSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase Storage is not configured" },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image must be smaller than 4 MB" },
        { status: 413 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    // WebP files start with "RIFF", a 4-byte size, then "WEBP"
    const header = Buffer.from(arrayBuffer).toString("latin1", 0, 12);
    if (!header.startsWith("RIFF") || header.slice(8) !== "WEBP") {
      return NextResponse.json(
        { error: "Only WebP images can be uploaded" },
        { status: 400 }
      );
    }

    const fileName = `products/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.webp`;

    const { error: uploadError } = await supabase.storage
      .from(SPARK_BUCKET)
      .upload(fileName, arrayBuffer, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      console.error("Supabase upload error:", uploadError);
      return NextResponse.json(
        { error: uploadError.message },
        { status: 500 }
      );
    }

    const { data: urlData } = supabase.storage
      .from(SPARK_BUCKET)
      .getPublicUrl(fileName);

    return NextResponse.json({ url: urlData.publicUrl }, { status: 201 });
  } catch (error) {
    console.error("POST /api/upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload WebP image" },
      { status: 500 }
    );
  }
}
