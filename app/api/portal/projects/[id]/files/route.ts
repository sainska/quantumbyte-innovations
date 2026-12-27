import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getProjectActor } from "@/lib/project-access";
import { hasSameOrigin } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

const maxFileSize = 4 * 1024 * 1024;
const allowedTypes = new Map([
  ["application/pdf", ".pdf"],
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["text/plain", ".txt"],
]);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }
  const { id: projectId } = await context.params;
  const actor = await getProjectActor(projectId);
  if (!actor) return NextResponse.json({ message: "Project was not found or access is denied." }, { status: 404 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size < 1 || file.size > maxFileSize) {
      return NextResponse.json({ message: "Choose a file smaller than 4 MB." }, { status: 400 });
    }

    const extension = allowedTypes.get(file.type);
    if (!extension) {
      return NextResponse.json({ message: "Supported files are PDF, JPEG, PNG, WebP, or plain text." }, { status: 415 });
    }
    const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 100) || "project-file";
    const storagePath = `${projectId}/${randomUUID()}-${baseName}${extension}`;
    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from("project-files")
      .upload(storagePath, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        upsert: false,
      });
    if (uploadError) {
      console.error("Project file upload failed", { message: uploadError.message });
      return NextResponse.json({ message: "File could not be uploaded. Try again." }, { status: 503 });
    }

    const { error: recordError } = await admin.from("project_files").insert({
      project_id: projectId,
      storage_path: storagePath,
      file_name: `${baseName}${extension}`,
      content_type: file.type,
      size_bytes: file.size,
      uploaded_by: actor.user.id,
    });
    if (recordError) {
      const { error: cleanupError } = await admin.storage.from("project-files").remove([storagePath]);
      if (cleanupError) {
        console.error("Orphaned project upload could not be removed", { message: cleanupError.message });
      }
      console.error("Project file record could not be saved", { code: recordError.code });
      return NextResponse.json({ message: "File could not be added to the project." }, { status: 503 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Project file request failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "File upload is temporarily unavailable." }, { status: 503 });
  }
}
