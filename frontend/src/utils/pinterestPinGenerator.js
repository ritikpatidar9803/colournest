import { resolveAssetUrl } from '../services/api';

const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const wrapCanvasText = (ctx, text, maxWidth) => {
  const words = String(text || '').split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = (line + ' ' + w).trim();
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
};

const drawImageCard = (ctx, img, x, y, w, h, angleDeg = 0) => {
  if (!img) return;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.shadowColor = 'rgba(37, 35, 58, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
};

export const generateProductPinterestPin = async (product) => {
  const W = 1000;
  const H = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#FFFCF7');
  grad.addColorStop(0.5, '#F5F3FF');
  grad.addColorStop(1, '#FCE7F3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Soft decorative circles
  ctx.fillStyle = 'rgba(253, 230, 138, 0.45)';
  ctx.beginPath();
  ctx.arc(140, 180, 140, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(249, 168, 212, 0.35)';
  ctx.beginPath();
  ctx.arc(880, 1280, 170, 0, Math.PI * 2);
  ctx.fill();

  // Top Age & Pages Pill
  const badgeText = `AGES ${product.ageGroup} YEARS  •  ${product.pageCount} PRINTABLE PAGES`;
  ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
  const badgeW = Math.min(W - 120, ctx.measureText(badgeText).width + 64);
  drawRoundedRect(ctx, (W - badgeW) / 2, 68, badgeW, 56, 28);
  ctx.fillStyle = '#FDE68A';
  ctx.fill();
  ctx.fillStyle = '#25233A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, W / 2, 97);

  // Product Title
  ctx.font = '700 54px "Fredoka", "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#25233A';
  const titleLines = wrapCanvasText(ctx, product.title, W - 120);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, 190 + idx * 66);
  });

  // Load Cover + up to 2 Preview Images + Logo
  const [coverImg, p1Img, p2Img, logoImg] = await Promise.all([
    loadImage(resolveAssetUrl(product.coverImage)),
    loadImage(product.previewImages?.[0] ? resolveAssetUrl(product.previewImages[0]) : ''),
    loadImage(product.previewImages?.[1] ? resolveAssetUrl(product.previewImages[1]) : ''),
    loadImage('/logo.png'),
  ]);

  // Draw fanned preview pages behind & main cover in center
  const baseTop = titleLines.length > 2 ? 410 : 370;
  if (p1Img) {
    drawImageCard(ctx, p1Img, 90, baseTop + 170, 360, 460, -8);
  }
  if (p2Img) {
    drawImageCard(ctx, p2Img, 550, baseTop + 170, 360, 460, 8);
  }
  if (coverImg) {
    drawImageCard(ctx, coverImg, 260, baseTop, 480, 600, 0);
  }

  // Bottom White Banner Card
  drawRoundedRect(ctx, 70, 1135, W - 140, 290, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(139, 92, 246, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Subtitle / CTA
  const effectivePrice =
    product.discountPrice !== null && product.discountPrice !== undefined && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;

  ctx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#8B5CF6';
  ctx.fillText('INSTANT A4 PDF DOWNLOAD', W / 2, 1200);

  ctx.font = '600 25px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#4B5563';
  ctx.fillText('Print Unlimited Times at Home • Screen-Free Fun', W / 2, 1248);

  // Price Pill + Brand Logo
  drawRoundedRect(ctx, 130, 1295, 340, 80, 40);
  ctx.fillStyle = '#8B5CF6';
  ctx.fill();
  ctx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`Get It Now • ₹${effectivePrice}`, 300, 1337);

  if (logoImg) {
    ctx.drawImage(logoImg, 535, 1303, 64, 64);
  }
  ctx.textAlign = 'left';
  ctx.font = '700 38px "Fredoka", Arial, sans-serif';
  ctx.fillStyle = '#25233A';
  ctx.fillText('ColourNest.in', logoImg ? 615 : 550, 1337);

  // Trigger download
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${product.slug || 'colournest'}-pinterest-pin.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
