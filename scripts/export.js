// Export — download canvas as PNG or JPG

/**
 * Export a canvas as a downloadable image file
 * @param {HTMLCanvasElement} canvas - the full-resolution canvas
 * @param {'png'|'jpg'} format
 * @param {string} filename - without extension
 */
export function exportCover(canvas, format, filename) {
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'jpg' ? 0.92 : undefined;
  const ext = format === 'png' ? 'png' : 'jpg';

  canvas.toBlob(
    (blob) => {
      if (!blob) {
        console.error('Export failed: toBlob returned null');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sanitizeFilename(filename)}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    mimeType,
    quality
  );
}

/**
 * Sanitize a filename — keep only safe characters
 */
function sanitizeFilename(name) {
  return name
    .replace(/[^a-zA-Z0-9_\-\s]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 80) || 'book-cover';
}
