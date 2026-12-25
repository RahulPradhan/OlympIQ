import { jsPDF } from 'jspdf';

let cachedLogoPromise = null;
let cachedLogoDataUrl = null;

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
        const radius = 26;
        ctx.beginPath();
        ctx.moveTo(radius, 0);
        ctx.lineTo(size - radius, 0);
        ctx.quadraticCurveTo(size, 0, size, radius);
        ctx.lineTo(size, size - radius);
        ctx.quadraticCurveTo(size, size, size - radius, size);
        ctx.lineTo(radius, size);
        ctx.quadraticCurveTo(0, size, 0, size - radius);
        ctx.lineTo(0, radius);
        ctx.quadraticCurveTo(0, 0, radius, 0);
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
    return renderBlobOrImageToRoundedPng(avatarUrl);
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

/**
 * Generates a jsPDF document instance for the given exam result and question-wise review.
 */
export function buildResultPdfDocument({ result, review = [], fallback = {}, logoDataUrl = cachedLogoDataUrl, studentPhotoDataUrl = null }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 38;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 46;
  let y = 0;

  const studentName = toPdfText(result?.studentName || fallback.studentName || 'Student');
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
    y = margin;
  }

  // Top OlympIQ Brand Header
  doc.setFillColor(20, 58, 75);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFillColor(22, 143, 169);
  doc.rect(0, 80, pageWidth, 4, 'F');

  let textStartX = margin;
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', margin, 17, 48, 48);
      textStartX = margin + 60;
    } catch {
      textStartX = margin;
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('OlympIQ', textStartX, 39);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(186, 232, 242);
  doc.text('STUDENT EXAMINATION PORTAL  |  OFFICIAL RESULT REPORT', textStartX, 56);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(classLabel, pageWidth - margin, 39, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(186, 232, 242);
  doc.text(testDate, pageWidth - margin, 56, { align: 'right' });

  y = 104;

  // Exam & Student Details Box
  const metaRows = [
    ['Student Name', studentName, 'Exam Name', examName],
    ['Class', classLabel, 'Subject', subject],
    ['Test Date', testDate, 'Time Taken', timeTaken]
  ];
  const metaBoxHeight = metaRows.length * 28 + 20;
  doc.setFillColor(246, 251, 253);
  doc.setDrawColor(205, 229, 236);
  doc.roundedRect(margin, y, contentWidth, metaBoxHeight, 8, 8, 'FD');

  const photoSize = studentPhotoDataUrl ? 72 : 0;
  const textAreaWidth = studentPhotoDataUrl ? (contentWidth - 28 - photoSize - 16) : (contentWidth - 28);
  const colW = (textAreaWidth - 10) / 2;
  metaRows.forEach((row, rIdx) => {
    const rowY = y + 18 + rIdx * 28;
    // Left pair
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(92, 116, 128);
    doc.text(row[0].toUpperCase(), margin + 14, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 53, 69);
    doc.text(doc.splitTextToSize(row[1], colW - 8)[0] || '-', margin + 14, rowY + 13);

    // Right pair
    const rightX = margin + 14 + colW + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(92, 116, 128);
    doc.text(row[2].toUpperCase(), rightX, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 53, 69);
    doc.text(doc.splitTextToSize(row[3], colW - 8)[0] || '-', rightX, rowY + 13);
  });

  if (studentPhotoDataUrl) {
    const photoX = margin + contentWidth - 14 - photoSize;
    const photoY = y + (metaBoxHeight - photoSize) / 2;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(180, 218, 228);
    doc.roundedRect(photoX - 3, photoY - 3, photoSize + 6, photoSize + 6, 10, 10, 'FD');
    try {
      doc.addImage(studentPhotoDataUrl, 'PNG', photoX, photoY, photoSize, photoSize);
    } catch {}
  }

  y += metaBoxHeight + 14;

  // Result Summary & Performance Feedback Card
  const perfColors = tonePalette(percentage);
  const feedbackLines = performanceMessage
    ? doc.splitTextToSize(performanceMessage, contentWidth - 170)
    : [];
  const summaryCardHeight = Math.max(108, 62 + feedbackLines.length * 13);
  ensureSpace(summaryCardHeight + 14);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(198, 229, 236);
  doc.roundedRect(margin, y, contentWidth, summaryCardHeight, 8, 8, 'FD');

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
    doc.setTextColor(79, 100, 110);
    doc.text(feedbackLines, margin + 14, y + 52);
  }

  // Score & Percentage on the right side
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(92, 116, 128);
  doc.text('RESULT SUMMARY', pageWidth - margin - 14, y + 22, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(22, 143, 169);
  doc.text(`${percentage}%`, pageWidth - margin - 14, y + 49, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 53, 69);
  doc.text(`${marksObtained} / ${totalMarks} Marks`, pageWidth - margin - 14, y + 67, { align: 'right' });

  // Count boxes row at bottom of summary or right below
  y += summaryCardHeight + 12;
  const statBoxes = [
    { label: 'Correct', value: String(correct), bg: [236, 250, 242], border: [178, 226, 202], text: [29, 122, 83] },
    { label: 'Incorrect', value: String(wrong), bg: [255, 243, 237], border: [242, 192, 173], text: [194, 75, 36] },
    { label: 'Unattempted', value: String(unattempted), bg: [242, 245, 247], border: [212, 221, 226], text: [85, 101, 111] },
    { label: 'Attempted', value: String(attempted), bg: [244, 250, 252], border: [198, 229, 236], text: [30, 53, 69] },
    { label: 'Total Qs', value: String(totalQuestions), bg: [244, 250, 252], border: [198, 229, 236], text: [30, 53, 69] }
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
    doc.setTextColor(92, 116, 128);
    doc.text(box.label.toUpperCase(), bx + boxW / 2, y + 37, { align: 'center' });
  });

  y += 64;

  // Question-wise Answer Review
  if (Array.isArray(review) && review.length > 0) {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 53, 69);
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
      doc.setDrawColor(214, 232, 238);
      doc.roundedRect(margin, y, contentWidth, cardHeight, 6, 6, 'FD');
      doc.setFillColor(...sPalette.accent);
      doc.rect(margin, y + 4, 4, cardHeight - 8, 'F');

      let cy = y + 18;
      // Question header row
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(61, 91, 105);
      doc.text(`QUESTION ${qNum}`, margin + 14, cy);

      const pillW = doc.getTextWidth(sPalette.label) + 16;
      doc.setFillColor(...sPalette.bg);
      doc.roundedRect(margin + 86, cy - 10, pillW, 14, 7, 7, 'F');
      doc.setFontSize(7.5);
      doc.setTextColor(...sPalette.text);
      doc.text(sPalette.label, margin + 94, cy - 0.5);

      doc.setFontSize(8.5);
      doc.setTextColor(92, 116, 128);
      doc.text(`Marks: ${marksAwarded} / ${maxMarks}`, pageWidth - margin - 12, cy, { align: 'right' });

      cy += 15;
      // Question text
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(30, 53, 69);
      doc.text(qLines, margin + 14, cy);
      cy += qLines.length * 13 + 4;

      // All options
      if (optionEntries.length) {
        optionEntries.forEach(entry => {
          doc.setFont('helvetica', entry.isCorrect || entry.isWrongSelected ? 'bold' : 'normal');
          doc.setFontSize(9.2);
          if (entry.isCorrect) doc.setTextColor(29, 122, 83);
          else if (entry.isWrongSelected) doc.setTextColor(194, 75, 36);
          else doc.setTextColor(58, 82, 96);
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
        doc.setFillColor(238, 247, 250);
        doc.setDrawColor(206, 231, 239);
        doc.roundedRect(margin + 14, cy, contentWidth - 26, expBoxH, 4, 4, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(39, 68, 84);
        doc.text(expLines, margin + 21, cy + 13);
      }

      y += cardHeight + 10;
    });
  }

  // Page numbers & footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(220, 234, 240);
    doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(122, 142, 153);
    doc.text('OlympIQ  |  Student Examination Portal', margin, pageHeight - 17);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 17, { align: 'right' });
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
  const { doc, fileName } = buildResultPdfDocument({ result, review, fallback, logoDataUrl, studentPhotoDataUrl });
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
