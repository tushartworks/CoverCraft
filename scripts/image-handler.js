// Image Handler — file upload, drag-drop, URL fetch, cover-fit math

/**
 * Load image from a File object
 * @param {File} file
 * @returns {Promise<HTMLImageElement>}
 */
export function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Not an image file'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to decode image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Load image from a URL (cross-origin)
 * @param {string} url
 * @returns {Promise<HTMLImageElement>}
 */
export function loadImageFromURL(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image from URL. Check that the URL is a direct image link and allows cross-origin access.'));
    img.src = url;
  });
}

/**
 * Cover-fit calculation — compute source crop rect to fill destination
 * while maintaining aspect ratio (like CSS object-fit: cover)
 * @param {number} imgW - source image width
 * @param {number} imgH - source image height
 * @param {number} canvasW - destination width
 * @param {number} canvasH - destination height
 * @returns {{ sx: number, sy: number, sw: number, sh: number }}
 */
export function coverFit(imgW, imgH, canvasW, canvasH) {
  const scale = Math.max(canvasW / imgW, canvasH / imgH);
  const sw = canvasW / scale;
  const sh = canvasH / scale;
  const sx = (imgW - sw) / 2;
  const sy = (imgH - sh) / 2;
  return { sx, sy, sw, sh };
}

/**
 * Draw image onto canvas with cover-fit
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLImageElement} img
 * @param {number} canvasW
 * @param {number} canvasH
 */
export function drawImageCover(ctx, img, canvasW, canvasH) {
  const { sx, sy, sw, sh } = coverFit(img.naturalWidth, img.naturalHeight, canvasW, canvasH);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
}

/**
 * Setup drag-and-drop + click-to-browse on an upload zone
 * @param {HTMLElement} zone - the .upload-zone element
 * @param {HTMLInputElement} fileInput - hidden file input
 * @param {function(HTMLImageElement): void} onImageLoaded - callback with loaded Image
 */
export function setupUploadZone(zone, fileInput, onImageLoaded) {
  // Click to browse
  zone.addEventListener('click', (e) => {
    if (e.target.closest('.btn-remove-img')) return;
    fileInput.click();
  });

  fileInput.addEventListener('change', async () => {
    if (fileInput.files.length === 0) return;
    try {
      const img = await loadImageFromFile(fileInput.files[0]);
      onImageLoaded(img);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Drag and drop
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });

  zone.addEventListener('dragleave', () => {
    zone.classList.remove('dragover');
  });

  zone.addEventListener('drop', async (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (!file) return;
    try {
      const img = await loadImageFromFile(file);
      onImageLoaded(img);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// Simple toast helper (uses the global toast container from index.html)
function showToast(message, type = 'error') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('exit');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
