"use client";
export async function readImage(file: File, limit = 1800) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10000000
  )
    throw Error("Choose a PNG, JPEG or WebP under 10 MB.");
  const image = await createImageBitmap(file).catch(() => null);
  if (
    !image ||
    image.width * image.height > 20000000 ||
    Math.min(image.width, image.height) < 30
  )
    throw Error("Unreadable image. Use a clear image up to 20 megapixels.");
  const canvas = document.createElement("canvas"),
    scale = Math.min(limit / Math.max(image.width, image.height), 1);
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.88);
}
