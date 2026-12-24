import { jsPDF } from 'jspdf';
import { PortfolioData } from '../types/portfolio';

export function downloadResumePdf(data: PortfolioData): void {
  const { resume } = data;

  // 1. If the owner uploaded a custom PDF resume in the dashboard, serve that exact file
  if (resume.customPdf?.dataUrl) {
    const a = document.createElement('a');
    a.href = resume.customPdf.dataUrl;
    a.download = resume.customPdf.fileName || resume.resumeFileName || 'Resume.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }

  // 2. If a bundled resume PDF is attached, serve the original attached PDF directly
  if (resume.bundledPdfUrl) {
    const a = document.createElement('a');
    a.href = resume.bundledPdfUrl;
    a.download = resume.resumeFileName || 'Rahul_Kumar_Resume.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }

  // 3. Fallback: generate an ATS-friendly PDF from live dashboard data
  downloadGeneratedResumePdf(data);
}

export function downloadGeneratedResumePdf(data: PortfolioData): void {
  const { profile, socials, skillGroups, projects, resume, appreciations } = data;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 46;
  const contentWidth = pageWidth - marginX * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 46) {
      doc.addPage();
      y = 48;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(34);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(title.toUpperCase(), marginX, y);
    y += 5;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 14;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text(profile.fullName || 'Portfolio Resume', marginX, y);
  y += 17;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  const roleLines = doc.splitTextToSize(profile.role || '', contentWidth);
  doc.text(roleLines, marginX, y);
  y += roleLines.length * 14 + 2;

  const contactParts = [profile.location, profile.email, profile.phone].filter(Boolean);
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  doc.text(contactParts.join('  ·  '), marginX, y);
  y += 12;

  const visibleSocials = socials
    .filter((s) => s.visible && s.url)
    .slice(0, 4)
    .map((s) => `${s.label}: ${s.url.replace(/^https?:\/\//, '')}`);
  if (visibleSocials.length > 0) {
    doc.setFontSize(8.2);
    doc.setTextColor(37, 99, 235);
    const wrappedSocials = doc.splitTextToSize(visibleSocials.join('  ·  '), contentWidth);
    doc.text(wrappedSocials, marginX, y);
    y += wrappedSocials.length * 11;
  }

  // Summary
  if (resume.summary.trim()) {
    drawSectionHeading('Professional Summary');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(resume.summary.trim(), contentWidth);
    doc.text(lines, marginX, y);
    y += lines.length * 13.5 + 4;
  }

  // Core Competencies & Skills
  if (skillGroups.length > 0) {
    drawSectionHeading('Core Competencies & Skills');
    skillGroups.forEach((group) => {
      ensureSpace(18);
      const line = `${group.category}: ${group.skills.map((s) => s.name).join(', ')}`;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.1);
      doc.setTextColor(30, 41, 59);
      const wrapped = doc.splitTextToSize(line, contentWidth);
      doc.text(wrapped, marginX, y);
      y += wrapped.length * 13;
    });
    y += 4;
  }

  // Experience
  if (resume.experiences.length > 0) {
    drawSectionHeading('Experience');
    resume.experiences.forEach((exp) => {
      ensureSpace(44);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${exp.role} — ${exp.company}`, marginX, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.6);
      doc.setTextColor(100, 116, 139);
      const rightText = [exp.location, exp.period].filter(Boolean).join(' · ');
      doc.text(rightText, pageWidth - marginX, y, { align: 'right' });
      y += 14;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.1);
      doc.setTextColor(30, 41, 59);
      exp.highlights
        .filter((h) => h.trim())
        .forEach((bullet) => {
          const wrapped = doc.splitTextToSize(`•  ${bullet.trim()}`, contentWidth - 8);
          ensureSpace(wrapped.length * 13);
          doc.text(wrapped, marginX + 6, y);
          y += wrapped.length * 12.8;
        });
      y += 8;
    });
  }

  // Programs & Initiatives
  if (projects.length > 0) {
    drawSectionHeading('Signature Programs & Initiatives');
    projects.slice(0, 4).forEach((proj) => {
      ensureSpace(34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.6);
      doc.setTextColor(15, 23, 42);
      doc.text(proj.title, marginX, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(100, 116, 139);
      doc.text(`${proj.category} · ${proj.year}`, pageWidth - marginX, y, { align: 'right' });
      y += 12.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const text = proj.impact ? `${proj.summary} Impact: ${proj.impact}.` : proj.summary;
      const wrapped = doc.splitTextToSize(text, contentWidth);
      doc.text(wrapped, marginX, y);
      y += wrapped.length * 12.4 + 4;
    });
  }

  // Education
  if (resume.education.length > 0) {
    drawSectionHeading('Education');
    resume.education.forEach((edu) => {
      ensureSpace(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.6);
      doc.setTextColor(15, 23, 42);
      doc.text(`${edu.degree} — ${edu.institution}`, marginX, y);
      if (edu.period) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.6);
        doc.setTextColor(100, 116, 139);
        doc.text(edu.period, pageWidth - marginX, y, { align: 'right' });
      }
      y += 13;
      if (edu.details) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.9);
        doc.setTextColor(51, 65, 85);
        const wrapped = doc.splitTextToSize(edu.details, contentWidth);
        doc.text(wrapped, marginX, y);
        y += wrapped.length * 12 + 3;
      }
    });
  }

  // Awards & Appreciations
  const highlights = [
    ...resume.certifications.filter((c) => c.trim()),
    ...appreciations
      .filter((a) => a.kind === 'Award' || a.kind === 'Recognition')
      .slice(0, 3)
      .map((a) => `${a.title} — ${a.issuer} (${a.year})`),
  ];
  if (highlights.length > 0) {
    drawSectionHeading('Awards & Recognition');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    highlights.forEach((item) => {
      const wrapped = doc.splitTextToSize(`•  ${item}`, contentWidth - 8);
      ensureSpace(wrapped.length * 13);
      doc.text(wrapped, marginX + 6, y);
      y += wrapped.length * 12.6;
    });
  }

  const fileName = resume.resumeFileName?.endsWith('.pdf')
    ? resume.resumeFileName
    : `${profile.fullName.replace(/\s+/g, '_') || 'Portfolio'}_Resume.pdf`;
  doc.save(fileName);
}
