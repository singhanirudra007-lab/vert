// Look for repeated, flat colors before applying pixel-art interpolation.
function hasFlatPalette(pixels) {
  const colors = new Set();
  let flat = 0, sampled = 0;
  const step = Math.max(1, Math.floor(pixels.length / 4096));
  for (let i = 1; i < pixels.length; i += step) {
    if ((pixels[i] >>> 24) === 0) continue;
    sampled++;
    colors.add(pixels[i]);
    if (pixels[i] === pixels[i - 1]) flat++;
  }
  return sampled > 0 && flat > sampled * 0.45 && colors.size < Math.max(16, sampled / 5);
}

function scalePixelArt(source, surface) {
  const { width, height } = source;
  const output = surface.createImageData(width * 2, height * 2);
  const src = new Uint32Array(source.data.buffer);
  const dst = new Uint32Array(output.data.buffer);
  const stride = width * 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x, j = 2 * y * stride + 2 * x;
      const center = src[i];
      const top = y ? src[i - width] : center;
      const bottom = y + 1 < height ? src[i + width] : center;
      const left = x ? src[i - 1] : center;
      const right = x + 1 < width ? src[i + 1] : center;
      const edge = top !== bottom && left !== right;
      dst[j] = edge && left === top ? left : center;
      dst[j + 1] = edge && top === right ? right : center;
      dst[j + stride] = edge && left === bottom ? left : center;
      dst[j + stride + 1] = edge && bottom === right ? right : center;
    }
  }
  return output;
}

function sharpen(source, surface) {
  const {width, height, data} = source;
  const output = surface.createImageData(width, height);
  output.data.set(data);
  const row = width * 4;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * row + 4 * x;
      if (Math.min(data[i+3], data[i-1], data[i+7], data[i-row+3], data[i+row+3]) < 250) continue;
      for (let c = i; c < i + 3; c++) {
        const mean = (data[c-4] + data[c+4] + data[c-row] + data[c+row]) / 4;
        const detail = data[c] - mean;
        if (Math.abs(detail) > 2) output.data[c] += Math.max(-28, Math.min(28, detail * 1.25));
      }
    }
  }
  return output;
}

export function drawUpscaled(image, destination) {
  const buffer = document.createElement('canvas');
  buffer.width = image.width;
  buffer.height = image.height;
  const surface = buffer.getContext('2d', {willReadFrequently:true});
  surface.drawImage(image, 0, 0);
  const source = surface.getImageData(0, 0, buffer.width, buffer.height);
  const art = hasFlatPalette(new Uint32Array(source.data.buffer));
  const enhanced = art ? scalePixelArt(source, surface) : sharpen(source, surface);
  buffer.width = enhanced.width;
  buffer.height = enhanced.height;
  surface.putImageData(enhanced, 0, 0);
  destination.imageSmoothingEnabled = !art;
  destination.imageSmoothingQuality = 'high';
  destination.drawImage(buffer, 0, 0, destination.canvas.width, destination.canvas.height);
  buffer.width = buffer.height = 0;
}
