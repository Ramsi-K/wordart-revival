// Browser file access: downloads and the clipboard. The only part of the file actions tests mock.

/** Save `blob` as a download named `fileName`. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copy text to the clipboard. Resolves false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const BAD_FILE_CHARS = /[\\/:*?"<>|\u0000-\u001f]/g;

/** A safe style file name without `.json`, or `fallback` when nothing is left. */
export function cleanFileName(typed: string, fallback: string): string {
  const name = typed.replace(BAD_FILE_CHARS, '').trim().replace(/\.json$/i, '').trim();
  return name === '' ? fallback : name.slice(0, 100);
}
