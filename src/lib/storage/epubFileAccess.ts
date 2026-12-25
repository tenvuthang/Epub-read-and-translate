import { invoke } from "@tauri-apps/api/core";

export async function checkEpubExists(filePath: string): Promise<boolean> {
  try {
    return await invoke<boolean>("check_epub_exists", { path: filePath });
  } catch {
    return false;
  }
}

export async function readEpubFile(filePath: string): Promise<ArrayBuffer> {
  const result = await invoke<ArrayBuffer | Uint8Array | number[]>("read_epub_file", {
    path: filePath,
  });

  if (result instanceof ArrayBuffer) {
    return result;
  }
  if (result instanceof Uint8Array) {
    return result.buffer.slice(
      result.byteOffset,
      result.byteOffset + result.byteLength
    ) as ArrayBuffer;
  }
  return new Uint8Array(result).buffer;
}
