import { jsPDF } from 'jspdf';

let cachedLogoPromise = null;
let cachedLogoDataUrl = null;
let cachedLetterheadFirst = null;
let cachedLetterheadCont = null;

function drawWatercolorPetal(ctx, originX, originY, angleRad, length, spread, cStart, cEnd) {
  ctx.save();
  ctx.translate(originX, originY);
  ctx.rotate(angleRad);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.48, -spread, length, 0);
  ctx.quadraticCurveTo(length * 0.48, spread, 0, 0);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, length, 0);
  grad.addColorStop(0, cStart);
  grad.addColorStop(1, cEnd);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

function renderLetterheadPageDataUrl(variant = 'first') {
  if (variant === 'first' && cachedLetterheadFirst) return cachedLetterheadFirst;
  if (variant !== 'first' && cachedLetterheadCont) return cachedLetterheadCont;
  if (typeof document === 'undefined') return null;

  try {
    const w = 892;
    const h = 1262;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Crisp Mint-Ivory stationery base matching OlympIQ logo theme
    ctx.fillStyle = '#fafefd';
    ctx.fillRect(0, 0, w, h);

    // Subtle seafoam-teal edge glow
    const paperGlow = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.18, w * 0.5, h * 0.5, w * 0.88);
    paperGlow.addColorStop(0, 'rgba(250, 254, 253, 0)');
    paperGlow.addColorStop(0.7, 'rgba(214, 244, 240, 0.34)');
    paperGlow.addColorStop(1, 'rgba(184, 232, 226, 0.46)');
    ctx.fillStyle = paperGlow;
    ctx.fillRect(0, 0, w, h);

    const waveAlphaBoost = variant === 'first' ? 1 : 0.45;

    // Top sweeping pastel teal & navy ribbon waves
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, variant === 'first' ? 230 : 120);
    ctx.bezierCurveTo(w * 0.65, variant === 'first' ? 290 : 145, w * 0.28, variant === 'first' ? 195 : 100, 0, variant === 'first' ? 265 : 130);
    ctx.closePath();
    const topWave1 = ctx.createLinearGradient(0, 0, w, 240);
    topWave1.addColorStop(0, `rgba(20, 184, 166, ${0.22 * waveAlphaBoost})`);
    topWave1.addColorStop(0.58, `rgba(94, 234, 212, ${0.18 * waveAlphaBoost})`);
    topWave1.addColorStop(1, `rgba(254, 240, 199, ${0.20 * waveAlphaBoost})`);
    ctx.fillStyle = topWave1;
    ctx.fill();

    if (variant === 'first') {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.72, 0);
      ctx.bezierCurveTo(w * 0.48, 115, w * 0.25, 290, 0, 390);
      ctx.closePath();
      const topWave2 = ctx.createLinearGradient(0, 0, w * 0.6, 360);
      topWave2.addColorStop(0, 'rgba(15, 50, 70, 0.16)');
      topWave2.addColorStop(1, 'rgba(20, 184, 166, 0.04)');
      ctx.fillStyle = topWave2;
      ctx.fill();
    }
    ctx.restore();

    // Top-left layered Navy + Emerald-Teal + Gold-Sparkle watercolor petals
    if (variant === 'first') {
      drawWatercolorPetal(ctx, -10, -8, 1.32, 265, 64, 'rgba(20, 184, 166, 0.28)', 'rgba(153, 246, 228, 0.14)');
      drawWatercolorPetal(ctx, 18, -14, 1.08, 225, 54, 'rgba(13, 148, 136, 0.42)', 'rgba(94, 234, 212, 0.16)');
      drawWatercolorPetal(ctx, 42, -16, 0.84, 185, 44, 'rgba(15, 50, 70, 0.56)', 'rgba(13, 148, 136, 0.28)');
      drawWatercolorPetal(ctx, 14, 8, 1.24, 165, 36, 'rgba(15, 50, 70, 0.66)', 'rgba(20, 184, 166, 0.34)');
      drawWatercolorPetal(ctx, 90, -10, 0.22, 175, 36, 'rgba(13, 148, 136, 0.46)', 'rgba(94, 234, 212, 0.18)');
      drawWatercolorPetal(ctx, 185, -18, 0.05, 170, 32, 'rgba(245, 158, 11, 0.32)', 'rgba(253, 230, 138, 0.10)');
    } else {
      drawWatercolorPetal(ctx, -8, -8, 1.15, 135, 32, 'rgba(15, 50, 70, 0.28)', 'rgba(20, 184, 166, 0.12)');
      drawWatercolorPetal(ctx, 22, -10, 0.75, 120, 26, 'rgba(13, 148, 136, 0.24)', 'rgba(94, 234, 212, 0.1)');
    }

    // Bottom sweeping seafoam-teal waves
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w, h);
    ctx.lineTo(0, h);
    ctx.lineTo(0, h - 180);
    ctx.bezierCurveTo(w * 0.28, h - 250, w * 0.66, h - 140, w, h - 240);
    ctx.closePath();
    const botWave1 = ctx.createLinearGradient(0, h - 240, w, h);
    botWave1.addColorStop(0, 'rgba(254, 240, 199, 0.14)');
    botWave1.addColorStop(0.55, 'rgba(94, 234, 212, 0.20)');
    botWave1.addColorStop(1, 'rgba(13, 148, 136, 0.26)');
    ctx.fillStyle = botWave1;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w, h);
    ctx.lineTo(w * 0.36, h);
    ctx.bezierCurveTo(w * 0.56, h - 90, w * 0.78, h - 210, w, h - 320);
    ctx.closePath();
    const botWave2 = ctx.createLinearGradient(w * 0.45, h - 260, w, h);
    botWave2.addColorStop(0, 'rgba(94, 234, 212, 0.08)');
    botWave2.addColorStop(1, 'rgba(15, 50, 70, 0.20)');
    ctx.fillStyle = botWave2;
    ctx.fill();
    ctx.restore();

    // Bottom-right layered Navy + Teal + Gold-Sparkle petals
    drawWatercolorPetal(ctx, w + 10, h + 10, -1.84, 240, 52, 'rgba(245, 158, 11, 0.30)', 'rgba(253, 230, 138, 0.14)');
    drawWatercolorPetal(ctx, w - 10, h + 14, -2.14, 195, 40, 'rgba(13, 148, 136, 0.54)', 'rgba(45, 212, 191, 0.24)');
    drawWatercolorPetal(ctx, w + 12, h - 34, -2.42, 175, 34, 'rgba(15, 50, 70, 0.68)', 'rgba(13, 148, 136, 0.34)');
    drawWatercolorPetal(ctx, w - 22, h + 12, -2.84, 168, 30, 'rgba(15, 50, 70, 0.64)', 'rgba(20, 184, 166, 0.32)');

    const dataUrl = canvas.toDataURL('image/png');
    if (variant === 'first') cachedLetterheadFirst = dataUrl;
    else cachedLetterheadCont = dataUrl;
    return dataUrl;
  } catch {
    return null;
  }
}

/**
 * Normalizes text for built-in PDF Helvetica (WinAnsi) encoding so symbols never render as garbled glyphs.
 */
export function toPdfText(value) {
  return String(value ?? '')
    .replace(/\u2014|\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u2713/g, 'OK')
    .replace(/\u2715/g, 'X')
    .replace(/\u00B7/g, ' | ')
    .replace(/[^\x20-\xFF\n]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function preloadLogoDataUrl(logoUrl) {
  if (cachedLogoDataUrl) return Promise.resolve(cachedLogoDataUrl);
  if (cachedLogoPromise) return cachedLogoPromise;
  if (!logoUrl || typeof document === 'undefined') return Promise.resolve(null);

  cachedLogoPromise = new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const targetSize = 128;
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, targetSize, targetSize);
        cachedLogoDataUrl = canvas.toDataURL('image/png');
        resolve(cachedLogoDataUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = logoUrl;
  });

  return cachedLogoPromise;
}

function renderBlobOrImageToRoundedPng(source) {
  return new Promise(resolve => {
    if (typeof document === 'undefined' || !source) {
      resolve(null);
      return;
    }
    const finalizeFromImg = (img, cleanup) => {
      try {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup?.();
          resolve(null);
          return;
        }
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        const natW = img.naturalWidth || img.width || size;
        const natH = img.naturalHeight || img.height || size;
        const scale = Math.max(size / natW, size / natH);
        const drawW = natW * scale;
        const drawH = natH * scale;
        const dx = (size - drawW) / 2;
        const dy = (size - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        const out = canvas.toDataURL('image/png');
        cleanup?.();
        resolve(out);
      } catch {
        cleanup?.();
        resolve(null);
      }
    };

    const img = new Image();
    if (typeof source === 'string') {
      img.crossOrigin = 'anonymous';
      img.onload = () => finalizeFromImg(img);
      img.onerror = () => resolve(null);
      img.src = source;
      return;
    }
    const objUrl = URL.createObjectURL(source);
    img.onload = () => finalizeFromImg(img, () => URL.revokeObjectURL(objUrl));
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(null);
    };
    img.src = objUrl;
  });
}

async function loadStudentAvatarDataUrl(studentAvatar) {
  if (!studentAvatar?.enabled || typeof window === 'undefined') return null;
  const { avatarProxyUrl, authToken, avatarUrl } = studentAvatar;
  if (avatarProxyUrl && authToken) {
    try {
      const res = await fetch(avatarProxyUrl, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const blob = await res.blob();
        const encoded = await renderBlobOrImageToRoundedPng(blob);
        if (encoded) return encoded;
      }
    } catch {}
  }
  if (avatarUrl) {
    try {
      const corsRes = await fetch(avatarUrl, { mode: 'cors', cache: 'no-store' });
      if (corsRes.ok) {
        const blob = await corsRes.blob();
        const encoded = await renderBlobOrImageToRoundedPng(blob);
        if (encoded) return encoded;
      }
    } catch {}
    const cacheBustedUrl = `${avatarUrl}${avatarUrl.includes('?') ? '&' : '?'}pdf_avatar=1`;
    return renderBlobOrImageToRoundedPng(cacheBustedUrl);
  }
  return null;
}

function buildSafeFileName(studentName, examName) {
  const base = `${studentName || 'Student'}-${examName || 'Result'}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${base || 'olympiq-result'}.pdf`;
}

function tonePalette(percentage) {
  if (percentage >= 90) return { bg: [223, 246, 234], text: [29, 122, 83] };
  if (percentage >= 75) return { bg: [223, 243, 248], text: [20, 122, 148] };
  if (percentage >= 60) return { bg: [231, 242, 252], text: [44, 102, 168] };
  if (percentage >= 40) return { bg: [253, 243, 221], text: [152, 107, 29] };
  return { bg: [243, 236, 251], text: [107, 75, 161] };
}

function statusPalette(status) {
  if (status === 'correct') {
    return {
      label: 'CORRECT',
      bg: [223, 246, 234],
      text: [29, 122, 83],
      accent: [38, 152, 104]
    };
  }
  if (status === 'incorrect') {
    return {
      label: 'INCORRECT',
      bg: [255, 236, 228],
      text: [194, 75, 36],
      accent: [224, 104, 57]
    };
  }
  return {
    label: 'UNATTEMPTED',
    bg: [235, 239, 242],
    text: [85, 101, 111],
    accent: [140, 155, 164]
  };
}

function getPositiveEncouragement({ studentName, percentage }) {
  const firstWord = String(studentName || '').trim().split(/\s+/)[0] || '';
  const nameTag = firstWord && !/^(student|guest)$/i.test(firstWord) ? firstWord : 'Champ';
  if (percentage >= 90) {
    return {
      heading: `A Note for ${nameTag}  |  Keep Shining Bright!`,
      body: 'Brilliant effort! Your curiosity, sharp thinking, and dedication truly stood out today. Keep exploring big ideas - you are on your way to Olympiad excellence!'
    };
  }
  if (percentage >= 75) {
    return {
      heading: `A Note for ${nameTag}  |  So Close to Mastery!`,
      body: 'Wonderful job! Your hard work is clearly paying off. A quick look at the tricky questions will make you unstoppable in your next challenge!'
    };
  }
  if (percentage >= 60) {
    return {
      heading: `A Note for ${nameTag}  |  Strong & Steady Progress!`,
      body: 'Nice going! Every question you solved today sharpened your skills a little more. Stay curious, practise step by step, and watch your confidence soar!'
    };
  }
  if (percentage > 0) {
    return {
      heading: `A Note for ${nameTag}  |  Proud of Your Courage!`,
      body: 'Every champion starts with a brave first attempt! Mistakes are simply clues showing what to master next. Read the explanations below and come back even stronger!'
    };
  }
  return {
    heading: `A Note for ${nameTag}  |  Great Step Forward!`,
    body: 'Showing up and trying is where every success story begins! Explore the solutions below at your own pace - one small practice today builds tomorrow\'s confidence!'
  };
}

/**
 * Generates a jsPDF document instance for the given exam result and question-wise review.
 */
export function buildResultPdfDocument({
  result,
  review = [],
  fallback = {},
  logoDataUrl = cachedLogoDataUrl,
  studentPhotoDataUrl = null,
  letterheadFirstDataUrl = renderLetterheadPageDataUrl('first'),
  letterheadContDataUrl = renderLetterheadPageDataUrl('cont')
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 38;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 48;
  let y = 0;

  if (letterheadFirstDataUrl) {
    try {
      doc.addImage(letterheadFirstDataUrl, 'PNG', 0, 0, pageWidth, pageHeight);
    } catch {}
  }

  const studentName = toPdfText(result?.studentName || fallback.studentName || 'Student');
  const studentEmail = toPdfText(result?.studentEmail || fallback.studentEmail || '');
  const studentMobile = toPdfText(result?.studentMobile || fallback.studentMobile || '');
  const subject = toPdfText(result?.subject || fallback.subject || '-');
  const classNumber = result?.classNumber ?? fallback.classNumber;
  const classLabel = classNumber ? `Class ${classNumber}` : '-';
  const examName = toPdfText(result?.examName || fallback.examName || (subject !== '-' ? `${subject} Exam` : 'Exam'));
  const testDate = toPdfText(result?.testDate || (result?.submittedAt ? new Date(result.submittedAt).toLocaleString() : new Date().toLocaleString()));
  const timeTaken = toPdfText(result?.timeTaken || fallback.timeTaken || 'Not recorded');
  const marksObtained = Number(result?.marksObtained ?? 0);
  const totalMarks = Number(result?.totalMarks ?? 0);
  const percentage = Number(result?.percentage ?? 0);
  const correct = Number(result?.correct ?? 0);
  const attempted = Number(result?.attempted ?? 0);
  const totalQuestions = Number(result?.totalQuestions ?? fallback.totalQuestions ?? review.length ?? attempted);
  const wrong = Number(result?.wrong ?? Math.max(0, attempted - correct));
  const unattempted = Number(result?.unattempted ?? Math.max(0, totalQuestions - attempted));
  const performanceLabel = toPdfText(result?.performanceLabel || fallback.performanceLabel || 'Keep Practicing');
  const performanceMessage = toPdfText(result?.performanceMessage || fallback.performanceMessage || '');

  function ensureSpace(neededHeight) {
    if (y + neededHeight <= bottomLimit) return;
    doc.addPage();
    if (letterheadContDataUrl) {
      try {
        doc.addImage(letterheadContDataUrl, 'PNG', 0, 0, pageWidth, pageHeight);
      } catch {}
    }
    y = margin + 4;
  }

  // Editorial Navy-Teal-Gold Letterhead Header (Page 1) matching OlympIQ logo
  let textStartX = margin;
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', margin, 32, 42, 42);
      textStartX = margin + 52;
    } catch {
      textStartX = margin;
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(15, 50, 70);
  doc.text('Olymp', textStartX, 51);
  const olympWidth = doc.getTextWidth('Olymp');
  doc.setTextColor(13, 148, 136);
  doc.text('IQ', textStartX + olympWidth, 51);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(70, 104, 118);
  doc.text('STUDENT EXAMINATION PORTAL', textStartX, 65);

  // Top-right authenticated student contact & session details (+ optional circular profile pic next to them)
  const headerAvatarSize = studentPhotoDataUrl ? 44 : 0;
  const contactRightX = studentPhotoDataUrl
    ? (pageWidth - margin - headerAvatarSize - 12)
    : (pageWidth - margin);

  const contactTopLines = [];
  if (studentEmail) contactTopLines.push({ text: studentEmail, bold: false });
  if (studentMobile) contactTopLines.push({ text: studentMobile, bold: false });
  if (!contactTopLines.length) contactTopLines.push({ text: 'Guest Practice Report', bold: false });
  contactTopLines.push({ text: `SOF Olympiad Prep  |  ${classLabel}`, bold: true });

  const startLineY = contactTopLines.length >= 3 ? 40 : 45;
  contactTopLines.forEach((line, idx) => {
    const lineY = startLineY + idx * 13;
    doc.setFont('helvetica', line.bold ? 'bold' : 'normal');
    doc.setFontSize(8.2);
    if (line.bold) doc.setTextColor(13, 148, 136);
    else doc.setTextColor(46, 78, 94);
    doc.text(line.text, contactRightX, lineY, { align: 'right' });
  });

  if (studentPhotoDataUrl) {
    const avatarX = pageWidth - margin - headerAvatarSize;
    const avatarY = 30;
    const avatarRadius = headerAvatarSize / 2;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(13, 148, 136);
    doc.setLineWidth(1.6);
    doc.circle(avatarX + avatarRadius, avatarY + avatarRadius, avatarRadius + 2.5, 'FD');
    doc.setLineWidth(0.5);
    try {
      doc.addImage(studentPhotoDataUrl, 'PNG', avatarX, avatarY, headerAvatarSize, headerAvatarSize);
    } catch {}
  }

  // Airy Editorial Headline
  y = 108;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19.5);
  doc.setTextColor(15, 50, 70);
  doc.text('OFFICIAL RESULT REPORT', margin, y);

  doc.setFillColor(13, 148, 136);
  doc.rect(margin, y + 6, 48, 2.2, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(margin + 52, y + 6, 18, 2.2, 'F');

  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(74, 104, 118);
  doc.text(`${examName}  |  ${testDate}`, margin, y);

  y += 14;

  // Exam & Student Details Box (Crisp Mint-Ivory Card)
  const metaRows = [
    ['Student Name', studentName, 'Exam Name', examName],
    ['Class', classLabel, 'Subject', subject],
    ['Test Date', testDate, 'Time Taken', timeTaken]
  ];
  const metaBoxHeight = metaRows.length * 28 + 20;
  doc.setFillColor(248, 253, 253);
  doc.setDrawColor(192, 227, 224);
  doc.roundedRect(margin, y, contentWidth, metaBoxHeight, 9, 9, 'FD');

  const textAreaWidth = contentWidth - 28;
  const colW = (textAreaWidth - 10) / 2;
  metaRows.forEach((row, rIdx) => {
    const rowY = y + 18 + rIdx * 28;
    // Left pair
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(78, 110, 122);
    doc.text(row[0].toUpperCase(), margin + 14, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 50, 70);
    doc.text(doc.splitTextToSize(row[1], colW - 8)[0] || '-', margin + 14, rowY + 13);

    // Right pair
    const rightX = margin + 14 + colW + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(78, 110, 122);
    doc.text(row[2].toUpperCase(), rightX, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 50, 70);
    doc.text(doc.splitTextToSize(row[3], colW - 8)[0] || '-', rightX, rowY + 13);
  });

  y += metaBoxHeight + 14;

  // Result Summary & Performance Feedback Card
  const perfColors = tonePalette(percentage);
  const feedbackLines = performanceMessage
    ? doc.splitTextToSize(performanceMessage, contentWidth - 170)
    : [];
  const summaryCardHeight = Math.max(108, 62 + feedbackLines.length * 13);
  ensureSpace(summaryCardHeight + 14);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(192, 227, 224);
  doc.roundedRect(margin, y, contentWidth, summaryCardHeight, 9, 9, 'FD');

  // Performance Label pill
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  const badgeWidth = Math.min(contentWidth - 180, doc.getTextWidth(performanceLabel) + 24);
  doc.setFillColor(...perfColors.bg);
  doc.roundedRect(margin + 14, y + 14, badgeWidth, 22, 11, 11, 'F');
  doc.setTextColor(...perfColors.text);
  doc.text(performanceLabel, margin + 26, y + 28.5);

  // Feedback message
  if (feedbackLines.length) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(64, 92, 106);
    doc.text(feedbackLines, margin + 14, y + 52);
  }

  // Score & Percentage on the right side
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(78, 110, 122);
  doc.text('RESULT SUMMARY', pageWidth - margin - 14, y + 22, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(13, 148, 136);
  doc.text(`${percentage}%`, pageWidth - margin - 14, y + 49, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 50, 70);
  doc.text(`${marksObtained} / ${totalMarks} Marks`, pageWidth - margin - 14, y + 67, { align: 'right' });

  // Count boxes row
  y += summaryCardHeight + 12;
  const statBoxes = [
    { label: 'Correct', value: String(correct), bg: [236, 250, 242], border: [178, 226, 202], text: [29, 122, 83] },
    { label: 'Incorrect', value: String(wrong), bg: [255, 241, 234], border: [242, 186, 162], text: [194, 75, 36] },
    { label: 'Unattempted', value: String(unattempted), bg: [242, 246, 248], border: [212, 222, 226], text: [78, 96, 106] },
    { label: 'Attempted', value: String(attempted), bg: [246, 252, 252], border: [192, 227, 224], text: [15, 50, 70] },
    { label: 'Total Qs', value: String(totalQuestions), bg: [246, 252, 252], border: [192, 227, 224], text: [15, 50, 70] }
  ];
  ensureSpace(56);
  const gap = 8;
  const boxW = (contentWidth - gap * (statBoxes.length - 1)) / statBoxes.length;
  statBoxes.forEach((box, idx) => {
    const bx = margin + idx * (boxW + gap);
    doc.setFillColor(...box.bg);
    doc.setDrawColor(...box.border);
    doc.roundedRect(bx, y, boxW, 46, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...box.text);
    doc.text(box.value, bx + boxW / 2, y + 23, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(78, 110, 122);
    doc.text(box.label.toUpperCase(), bx + boxW / 2, y + 37, { align: 'center' });
  });

  y += 60;

  // Uplifting Positive Note Banner for the Student
  const note = getPositiveEncouragement({ studentName, percentage });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  const noteBodyLines = doc.splitTextToSize(toPdfText(note.body), contentWidth - 60);
  const noteCardH = 48 + noteBodyLines.length * 12.5;
  ensureSpace(noteCardH + 14);

  doc.setFillColor(255, 251, 238);
  doc.setDrawColor(242, 209, 134);
  doc.roundedRect(margin, y, contentWidth, noteCardH, 8, 8, 'FD');

  // Left teal + gold accent bar
  doc.setFillColor(13, 148, 136);
  doc.rect(margin, y + 5, 4, noteCardH - 10, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(margin + 4, y + 5, 2, noteCardH - 10, 'F');

  // Small golden sparkle badge on left (echoing OlympIQ logo star)
  const badgeCx = margin + 24;
  const badgeCy = y + 23;
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(245, 158, 11);
  doc.circle(badgeCx, badgeCy, 10, 'FD');
  doc.setFillColor(245, 158, 11);
  doc.triangle(badgeCx, badgeCy - 6, badgeCx - 2.3, badgeCy + 1, badgeCx + 2.3, badgeCy + 1, 'F');
  doc.triangle(badgeCx, badgeCy + 6, badgeCx - 2.3, badgeCy - 1, badgeCx + 2.3, badgeCy - 1, 'F');
  doc.triangle(badgeCx - 6, badgeCy, badgeCx + 1, badgeCy - 2.3, badgeCx + 1, badgeCy + 2.3, 'F');
  doc.triangle(badgeCx + 6, badgeCy, badgeCx - 1, badgeCy - 2.3, badgeCx - 1, badgeCy + 2.3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 50, 70);
  doc.text(doc.splitTextToSize(toPdfText(note.heading), contentWidth - 60)[0] || '', margin + 42, y + 20);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(46, 78, 94);
  doc.text(noteBodyLines, margin + 42, y + 35);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(13, 148, 136);
  doc.text('- Team OlympIQ', pageWidth - margin - 14, y + noteCardH - 9, { align: 'right' });

  y += noteCardH + 14;

  // Question-wise Answer Review
  if (Array.isArray(review) && review.length > 0) {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 50, 70);
    doc.text('Question-wise Answer Review', margin, y);
    y += 14;

    review.forEach((item, idx) => {
      const qNum = item.questionNumber ?? idx + 1;
      const status = item.status || (item.yourAnswer === 'Not answered' || item.yourAnswer === 'Not attempted' ? 'unattempted' : 'incorrect');
      const sPalette = statusPalette(status);
      const qText = toPdfText(item.question || '');
      const qLines = doc.splitTextToSize(qText, contentWidth - 28);
      const yourAnswer = toPdfText(item.yourAnswer || 'Not attempted');
      const correctAnswer = toPdfText(item.correctAnswer || '');
      const explanation = toPdfText(item.explanation || '');
      const marksAwarded = item.marksAwarded ?? 0;
      const maxMarks = item.maxMarks ?? 1;

      const optionEntries = item.options
        ? ['A', 'B', 'C', 'D'].map(letter => {
            const tags = [];
            if (item.selectedOption === letter) tags.push('Your Answer');
            if (item.correctOption === letter) tags.push('Correct');
            const suffix = tags.length ? ` [${tags.join(', ')}]` : '';
            return {
              letter,
              lines: doc.splitTextToSize(`${letter}. ${toPdfText(item.options[letter] || '')}${suffix}`, contentWidth - 40),
              isCorrect: item.correctOption === letter,
              isWrongSelected: item.selectedOption === letter && item.correctOption !== letter
            };
          })
        : [];

      const yourAnsLines = doc.splitTextToSize(`Student's Selected Answer: ${yourAnswer}`, contentWidth - 28);
      const corrAnsLines = doc.splitTextToSize(`Correct Answer: ${correctAnswer}`, contentWidth - 28);
      const expLines = explanation ? doc.splitTextToSize(`Explanation: ${explanation}`, contentWidth - 36) : [];

      const optionsHeight = optionEntries.reduce((sum, entry) => sum + entry.lines.length * 12 + 4, 0);
      const cardHeight = 32
        + qLines.length * 13 + 6
        + (optionsHeight ? optionsHeight + 4 : 0)
        + yourAnsLines.length * 12
        + corrAnsLines.length * 12 + 8
        + (expLines.length ? expLines.length * 12 + 16 : 0)
        + 10;

      ensureSpace(Math.min(cardHeight, bottomLimit - margin));

      // Card outline + left accent bar
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(196, 229, 226);
      doc.roundedRect(margin, y, contentWidth, cardHeight, 6, 6, 'FD');
      doc.setFillColor(...sPalette.accent);
      doc.rect(margin, y + 4, 4, cardHeight - 8, 'F');

      let cy = y + 18;
      // Question header row
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(58, 92, 106);
      doc.text(`QUESTION ${qNum}`, margin + 14, cy);

      const pillW = doc.getTextWidth(sPalette.label) + 16;
      doc.setFillColor(...sPalette.bg);
      doc.roundedRect(margin + 86, cy - 10, pillW, 14, 7, 7, 'F');
      doc.setFontSize(7.5);
      doc.setTextColor(...sPalette.text);
      doc.text(sPalette.label, margin + 94, cy - 0.5);

      doc.setFontSize(8.5);
      doc.setTextColor(78, 110, 122);
      doc.text(`Marks: ${marksAwarded} / ${maxMarks}`, pageWidth - margin - 12, cy, { align: 'right' });

      cy += 15;
      // Question text
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 50, 70);
      doc.text(qLines, margin + 14, cy);
      cy += qLines.length * 13 + 4;

      // All options
      if (optionEntries.length) {
        optionEntries.forEach(entry => {
          doc.setFont('helvetica', entry.isCorrect || entry.isWrongSelected ? 'bold' : 'normal');
          doc.setFontSize(9.2);
          if (entry.isCorrect) doc.setTextColor(29, 122, 83);
          else if (entry.isWrongSelected) doc.setTextColor(194, 75, 36);
          else doc.setTextColor(52, 82, 96);
          doc.text(entry.lines, margin + 20, cy);
          cy += entry.lines.length * 12 + 3;
        });
        cy += 3;
      }

      // Selected & Correct answers summary
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...sPalette.text);
      doc.text(yourAnsLines, margin + 14, cy);
      cy += yourAnsLines.length * 12;

      doc.setTextColor(29, 122, 83);
      doc.text(corrAnsLines, margin + 14, cy);
      cy += corrAnsLines.length * 12 + 4;

      // Explanation box
      if (expLines.length) {
        const expBoxH = expLines.length * 12 + 12;
        doc.setFillColor(238, 249, 248);
        doc.setDrawColor(190, 227, 224);
        doc.roundedRect(margin + 14, cy, contentWidth - 26, expBoxH, 4, 4, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(36, 70, 84);
        doc.text(expLines, margin + 21, cy + 13);
      }

      y += cardHeight + 10;
    });
  }

  // Page numbers & footer on every page (clear of bottom-right petals)
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(198, 229, 226);
    doc.line(margin, pageHeight - 31, pageWidth - margin - 64, pageHeight - 31);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(82, 112, 124);
    doc.text('OlympIQ  |  Student Examination Portal', margin, pageHeight - 17);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth / 2, pageHeight - 17, { align: 'center' });
  }

  return { doc, fileName: buildSafeFileName(studentName, examName) };
}

/**
 * Generates and triggers a PDF download compatible with desktop and mobile browsers (Android Chrome & iOS Safari).
 */
export async function downloadResultPdf({ result, review = [], fallback = {}, logoUrl, studentAvatar = null }) {
  const [logoDataUrl, studentPhotoDataUrl] = await Promise.all([
    cachedLogoDataUrl ? Promise.resolve(cachedLogoDataUrl) : (logoUrl ? preloadLogoDataUrl(logoUrl) : Promise.resolve(null)),
    loadStudentAvatarDataUrl(studentAvatar)
  ]);
  const letterheadFirstDataUrl = renderLetterheadPageDataUrl('first');
  const letterheadContDataUrl = renderLetterheadPageDataUrl('cont');
  if (typeof window !== 'undefined') {
    await new Promise(resolve => setTimeout(resolve, 16));
  }
  const { doc, fileName } = buildResultPdfDocument({
    result,
    review,
    fallback,
    logoDataUrl,
    studentPhotoDataUrl,
    letterheadFirstDataUrl,
    letterheadContDataUrl
  });
  const blob = doc.output('blob');

  const isIos = typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );

  // iOS Safari often ignores `<a download>` on blob URLs; prefer Web Share API with File when available, else open blob tab
  if (isIos && typeof navigator !== 'undefined' && typeof File !== 'undefined' && navigator.canShare) {
    try {
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
      if (navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({ files: [pdfFile], title: fileName });
        return { method: 'share', fileName };
      }
    } catch (err) {
      if (err?.name === 'AbortError') return { method: 'cancelled', fileName };
    }
  }

  const blobUrl = URL.createObjectURL(blob);
  try {
    if (isIos) {
      const opened = window.open(blobUrl, '_blank', 'noopener');
      if (!opened) window.location.assign(blobUrl);
    } else {
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  } finally {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  }

  return { method: 'download', fileName };
}
