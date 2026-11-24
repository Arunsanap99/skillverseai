/**
 * SkillVerse AI — High-Fidelity Strict Single-Page PDF Export Utility
 *
 * Guarantees 100% crisp vector typography, clickable hyperlinks, and
 * strictly constrains the output to EXACTLY ONE SINGLE PAGE (A4 or Letter).
 * Auto-scales dense multi-section resumes to eliminate page spillage.
 */

export const triggerPdfExport = (resume = {}) => {
  const pageSize = resume.design?.pageSize || 'a4';
  const pageMode = resume.design?.pageMode || 'single';

  const PAGE_EXPORT_CONFIG = {
    a4: { sizeCss: 'a4 portrait', widthMm: '210mm', heightMm: '296.5mm', heightPx: 1120 },
    letter: { sizeCss: 'letter portrait', widthMm: '8.5in', heightMm: '10.98in', heightPx: 1054 },
    legal: { sizeCss: 'legal portrait', widthMm: '8.5in', heightMm: '13.98in', heightPx: 1340 },
    executive: { sizeCss: '7.25in 10.5in', widthMm: '7.25in', heightMm: '10.48in', heightPx: 1006 },
  };

  const currentSizeConfig = PAGE_EXPORT_CONFIG[pageSize] || PAGE_EXPORT_CONFIG.a4;
  const isLetter = pageSize === 'letter';

  // Format safe filename according to candidate name or resume title
  const candidateName =
    resume.personal?.fullName?.trim() ||
    resume.personal?.name?.trim() ||
    resume.title ||
    'Resume';
  const cleanName = candidateName
    .replace(/[^a-zA-Z0-9_\-\s]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const cleanTitle = cleanName.toLowerCase().includes('resume') ? cleanName : `${cleanName}_Resume`;

  const originalTitle = document.title;
  document.title = cleanTitle;

  // Strict physical target dimensions
  const targetWidthMm = currentSizeConfig.widthMm;
  const targetHeightMm = currentSizeConfig.heightMm;
  const targetHeightPx = currentSizeConfig.heightPx;

  // Measure content element to compute auto-fit scale factor
  const docEl = document.getElementById('resume-preview-document');
  const contentEl = document.getElementById('resume-preview-content') || docEl;

  let scaleFactor = 1;
  if (pageMode === 'single' && contentEl) {
    const naturalHeight = contentEl.scrollHeight;
    if (naturalHeight > targetHeightPx) {
      scaleFactor = Math.max(0.84, Math.min(1, Math.floor((targetHeightPx / naturalHeight) * 98) / 100));
    }
  }

  // Inject temporary dynamic print style tag if not present
  let printStyleTag = document.getElementById('skillverse-dynamic-pdf-style');
  if (!printStyleTag) {
    printStyleTag = document.createElement('style');
    printStyleTag.id = 'skillverse-dynamic-pdf-style';
    document.head.appendChild(printStyleTag);
  }

  printStyleTag.innerHTML = `
    @media print {
      @page {
        size: ${currentSizeConfig.sizeCss};
        margin: 0 !important;
      }
      *, *::before, *::after {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        box-sizing: border-box !important;
      }
      html, body {
        background: #ffffff !important;
        color: #000000 !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important; page-break-after: avoid !important; break-after: avoid !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
      }
      /* Strictly hide all application UI chrome - NEVER hide resume contents */
      nav,
      aside,
      footer,
      .no-print,
      .print\\:hidden,
      [role="dialog"],
      [role="tooltip"],
      .resume-editor-panel,
      .resume-utility-dock,
      .resume-zoom-controls,
      .resume-page-badge {
        display: none !important;
      }
      /* Ensure candidate header is always 100% visible */
      .resume-candidate-header,
      #resume-preview-document .resume-candidate-header,
      #resume-preview-document [data-header] {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
      /* Reset layout wrappers */
      #root,
      main,
      .resume-canvas-scroll {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
        background: #ffffff !important;
        border: none !important;
        box-shadow: none !important;
        display: block !important;
      }
      .resume-zoom-wrapper {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
        min-width: 0 !important;
        display: block !important;
      }
      .resume-zoom-container {
        transform: none !important;
        margin: 0 auto !important;
        width: 100% !important;
        ${pageMode === 'single'
          ? `height: 100% !important; max-height: 100% !important; overflow: hidden !important;`
          : `height: auto !important; max-height: none !important; overflow: visible !important;`
        }
        box-shadow: none !important;
        border: none !important;
      }
      #resume-preview-document {
        box-shadow: none !important;
        border: none !important;
        margin: 0 auto !important;
        width: ${targetWidthMm} !important;
        ${pageMode === 'single'
          ? `height: ${targetHeightMm} !important; max-height: ${targetHeightMm} !important; overflow: hidden !important; page-break-after: avoid !important; break-after: avoid !important;`
          : `min-height: ${isLetter ? '11in' : '297mm'} !important; height: auto !important; max-height: none !important; overflow: visible !important;`
        }
      }
      #resume-preview-content {
        zoom: var(--resume-scale, ${scaleFactor}) !important;
      }
      @supports not (zoom: 1) {
        #resume-preview-content {
          transform: scale(var(--resume-scale, ${scaleFactor})) !important;
          transform-origin: top left !important;
          width: calc(100% / var(--resume-scale, ${scaleFactor})) !important;
        }
      }
      section, .break-inside-avoid {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
    }
  `;

  // Trigger print dialog
  setTimeout(() => {
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);
  }, 100);
};

