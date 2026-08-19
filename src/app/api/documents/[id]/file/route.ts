import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getStorage } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.officeId) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }
  const { id } = await context.params;
  const document = await prisma.document.findFirst({
    where: { id, officeId: session.user.officeId, deletedAt: null },
  });
  if (!document) {
    return NextResponse.json({ error: "Documento não encontrado" }, { status: 404 });
  }
  const body = await getStorage().read(document.storageKey);
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": document.mimeType,
      "Content-Disposition": `attachment; filename="${document.originalFilename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
