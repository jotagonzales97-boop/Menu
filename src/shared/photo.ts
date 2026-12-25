/** Makes a photo from the phone small enough to send: scaled down on the device and lowered in quality until it fits. */
export async function shrinkPhoto(file: File, side: number, maxChars: number): Promise<string> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  for (let size = side; ; size *= 0.75) {
    const k = Math.min(1, size / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * k));
    canvas.height = Math.max(1, Math.round(image.height * k));
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.55]) {
      // jpeg where the browser cannot write webp
      const data = canvas.toDataURL('image/webp', quality);
      const best = data.startsWith('data:image/webp') ? data : canvas.toDataURL('image/jpeg', quality);
      if (best.length <= maxChars) return best;
    }
    if (size < 200) throw new Error('photo too heavy');
  }
}
