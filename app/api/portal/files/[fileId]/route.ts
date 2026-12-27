import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await context.params;
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ message: "Sign in is required." }, { status: 401 });
  }

  const { data: file, error } = await supabase
    .from("project_files")
    .select("storage_path, file_name")
    .eq("id", fileId)
    .single();
  if (error || !file) {
    return NextResponse.json({ message: "File was not found or access is denied." }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: signedFile, error: signedError } = await admin.storage
    .from("project-files")
    .createSignedUrl(file.storage_path, 60, { download: file.file_name });
  if (signedError || !signedFile) {
    console.error("Project file link could not be created", { message: signedError?.message });
    return NextResponse.json({ message: "File download is temporarily unavailable." }, { status: 503 });
  }
  return NextResponse.redirect(signedFile.signedUrl, { status: 303 });
}
