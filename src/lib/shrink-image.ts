// Phone photos are often 3 to 12 MB, but a Vercel function accepts about 4.5 MB per
// request, so a big photo never reaches the server's own size check. Shrink it in
// the browser first: longest side 1600 px, JPEG, usually 200 to 500 KB.
const MAX_SIDE = 1600;
export const MAX_UPLOAD = 4 * 1024 * 1024; // stay under the platform limit with room for the form fields

export async function shrinkImage(file: File): Promise<File> {
  // imageOrientation keeps portrait phone photos upright.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.82));
  if (!blob || blob.size >= file.size) return file; // already small: keep the original
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}
