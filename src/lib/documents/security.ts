export class DocumentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentValidationError";
  }
}

const MAGIC = {
  pdf: [0x25, 0x50, 0x44, 0x46, 0x2d],
  png: [0x89, 0x50, 0x4e, 0x47],
  jpg: [0xff, 0xd8, 0xff],
};

function startsWith(buffer: Buffer, sig: number[]): boolean {
  return sig.every((byte, index) => buffer[index] === byte);
}

export function validateDocumentBuffer(input: {
  buffer: Buffer;
  filename: string;
  maxBytes: number;
  allowedExtensions: string[];
}): { extension: string; mimeType: string } {
  const { buffer, filename, maxBytes, allowedExtensions } = input;
  if (!buffer.length) {
    throw new DocumentValidationError("Arquivo vazio.");
  }
  if (buffer.length > maxBytes) {
    throw new DocumentValidationError("Arquivo excede o tamanho máximo permitido.");
  }

  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  if (!allowedExtensions.map((item) => item.toLowerCase()).includes(extension)) {
    throw new DocumentValidationError(`Extensão não permitida: .${extension}`);
  }

  if (startsWith(buffer, [0x4d, 0x5a]) || startsWith(buffer, [0x7f, 0x45, 0x4c, 0x46])) {
    throw new DocumentValidationError("Tipo de arquivo potencialmente perigoso foi rejeitado.");
  }

  if (extension === "pdf") {
    if (!startsWith(buffer, MAGIC.pdf)) {
      throw new DocumentValidationError("O conteúdo não corresponde a um PDF válido.");
    }
    const head = buffer.subarray(0, Math.min(buffer.length, 2048)).toString("latin1");
    if (/\/JavaScript|\/JS\b|\/Launch/i.test(head)) {
      throw new DocumentValidationError("PDF rejeitado por conter ações potencialmente inseguras.");
    }
    return { extension, mimeType: "application/pdf" };
  }

  if (extension === "png") {
    if (!startsWith(buffer, MAGIC.png)) {
      throw new DocumentValidationError("O conteúdo não corresponde a uma imagem PNG válida.");
    }
    return { extension, mimeType: "image/png" };
  }

  if (extension === "jpg" || extension === "jpeg") {
    if (!startsWith(buffer, MAGIC.jpg)) {
      throw new DocumentValidationError("O conteúdo não corresponde a uma imagem JPEG válida.");
    }
    return { extension, mimeType: "image/jpeg" };
  }

  throw new DocumentValidationError("Formato não suportado.");
}
