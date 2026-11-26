import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppSettings, MonthlyStats } from '../types/worklog';
import {
  SPANISH_MONTHS,
  SPANISH_WEEKDAYS_FULL,
  formatCurrency,
  formatHours,
  formatShortSpanishDate,
  parseISODate,
} from './dateUtils';

export interface PdfExportResult {
  filename: string;
  download: () => void;
  share: () => Promise<boolean>;
  getBlobUrl: () => string;
}

export function buildMonthlyPdf(
  stats: MonthlyStats,
  settings: AppSettings
): PdfExportResult {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const monthLabel = SPANISH_MONTHS[stats.month];
  const periodTitle = `${monthLabel} ${stats.year}`;
  const sym = settings.currencySymbol;
  const hasRetention = settings.taxRetentionPercent > 0;

  // Top accent bar
  doc.setFillColor(15, 118, 110); // #0F766E
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Header block
  let y = 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('Informe Mensual de Horas e Ingresos', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  y += 6;
  doc.text(`Período: ${periodTitle}`, margin, y);

  const generatedDate = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  doc.text(`Emitido: ${generatedDate}`, pageWidth - margin, y, { align: 'right' });

  // Worker / Client Metadata Box (if configured)
  const metaLines: string[] = [];
  if (settings.workerName.trim()) {
    metaLines.push(`Trabajador/a: ${settings.workerName.trim()}${settings.workerRole.trim() ? ` · ${settings.workerRole.trim()}` : ''}`);
  }
  if (settings.companyOrClient.trim()) {
    metaLines.push(`Empresa / Cliente: ${settings.companyOrClient.trim()}`);
  }
  if (metaLines.length > 0) {
    y += 5;
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    const boxH = metaLines.length * 5.5 + 5;
    doc.roundedRect(margin, y, pageWidth - margin * 2, boxH, 2, 2, 'FD');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    metaLines.forEach((line, idx) => {
      doc.text(line, margin + 4, y + 5.5 + idx * 5.5);
    });
    y += boxH + 6;
  } else {
    y += 8;
  }

  // Executive KPI Strip (4 boxes)
  const kpiGap = 4;
  const kpiW = (pageWidth - margin * 2 - kpiGap * 3) / 4;
  const kpiH = 20;
  const kpis = [
    {
      label: 'DÍAS TRABAJADOS',
      value: `${stats.daysWorked}`,
      sub: `${stats.entriesCount} registros`,
      highlight: false,
    },
    {
      label: 'HORAS TOTALES',
      value: formatHours(stats.totalHours),
      sub: `Media ${formatHours(stats.avgHoursPerDay)}/día`,
      highlight: false,
    },
    {
      label: hasRetention ? 'TOTAL BRUTO' : 'INGRESO TOTAL',
      value: formatCurrency(stats.totalGross, sym),
      sub: `${formatCurrency(stats.avgHourlyRate, sym)}/h media`,
      highlight: !hasRetention,
    },
    {
      label: hasRetention ? `NETO (-${settings.taxRetentionPercent}%)` : 'MEDIA DIARIA',
      value: hasRetention
        ? formatCurrency(stats.totalNet, sym)
        : formatCurrency(stats.avgIncomePerDay, sym),
      sub: hasRetention
        ? `Retención: -${formatCurrency(stats.totalRetention, sym)}`
        : 'Por día trabajado',
      highlight: hasRetention,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (kpiW + kpiGap);
    if (kpi.highlight) {
      doc.setFillColor(240, 253, 250);
      doc.setDrawColor(15, 118, 110);
    } else {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
    }
    doc.roundedRect(x, y, kpiW, kpiH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(kpi.highlight ? 15 : 100, kpi.highlight ? 118 : 116, kpi.highlight ? 110 : 139);
    doc.text(kpi.label, x + 3.5, y + 5.5);

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(kpi.value, x + 3.5, y + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.sub, x + 3.5, y + 17.2);
  });

  y += kpiH + 9;

  // Section 1: Summary by Tariff / Category
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Resumen por tipo de jornada / tarifa', margin, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Tipo de jornada', 'Registros', 'Horas', 'Tarifa / h', '% Ingreso', 'Subtotal']],
    body: stats.byTariff.map((t) => [
      t.tariffName,
      `${t.entriesCount} (${t.daysCount} d)`,
      formatHours(t.totalHours),
      formatCurrency(t.hourlyRate, sym),
      `${t.percentageOfIncome.toFixed(1)}%`,
      formatCurrency(t.subtotal, sym),
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: [15, 118, 110],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      cellPadding: 2.8,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
      cellPadding: 2.6,
    },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = (doc as any).lastAutoTable.finalY + 9;

  // Section 2: Detailed Daily Breakdown
  if (y > pageHeight - 40) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Desglose diario detallado', margin, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Fecha', 'Día', 'Tipo / Tarifa', 'Horario / Notas', 'Horas', 'Tarifa/h', 'Importe']],
    body: stats.entries.map((entry) => {
      const wd = SPANISH_WEEKDAYS_FULL[parseISODate(entry.date).getDay()];
      const schedule =
        entry.startTime && entry.endTime
          ? `${entry.startTime}-${entry.endTime}${entry.breakMinutes ? ` (-${entry.breakMinutes}m)` : ''}`
          : '';
      const details = [schedule, entry.note].filter(Boolean).join(' · ') || '—';
      const subtotal = Math.round(entry.hours * entry.hourlyRate * 100) / 100;
      return [
        formatShortSpanishDate(entry.date),
        wd,
        entry.tariffName,
        details,
        formatHours(entry.hours),
        formatCurrency(entry.hourlyRate, sym),
        formatCurrency(subtotal, sym),
      ];
    }),
    foot: [
      [
        'TOTAL MENSUAL',
        `${stats.daysWorked} días`,
        '',
        '',
        formatHours(stats.totalHours),
        '',
        formatCurrency(stats.totalGross, sym),
      ],
    ],
    theme: 'striped',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      cellPadding: 2.6,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
      cellPadding: 2.4,
    },
    footStyles: {
      fillColor: [240, 253, 250],
      textColor: [15, 118, 110],
      fontSize: 8.5,
      fontStyle: 'bold',
      cellPadding: 3,
    },
    columnStyles: {
      0: { cellWidth: 21 },
      1: { cellWidth: 20 },
      2: { cellWidth: 32 },
      4: { halign: 'right', cellWidth: 16 },
      5: { halign: 'right', cellWidth: 22 },
      6: { halign: 'right', fontStyle: 'bold', cellWidth: 24 },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = (doc as any).lastAutoTable.finalY + 8;

  // Final Totals Box (especially helpful when retention % is active)
  if (y > pageHeight - 36) {
    doc.addPage();
    y = 20;
  }

  const summaryBoxW = 84;
  const summaryBoxX = pageWidth - margin - summaryBoxW;
  const boxHeight = hasRetention ? 24 : 14;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(summaryBoxX, y, summaryBoxW, boxHeight, 2, 2, 'FD');

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');

  if (hasRetention) {
    doc.text('Total Bruto:', summaryBoxX + 4, y + 6.5);
    doc.text(formatCurrency(stats.totalGross, sym), summaryBoxX + summaryBoxW - 4, y + 6.5, { align: 'right' });

    doc.text(`Retención (${settings.taxRetentionPercent}%):`, summaryBoxX + 4, y + 12.5);
    doc.text(`-${formatCurrency(stats.totalRetention, sym)}`, summaryBoxX + summaryBoxW - 4, y + 12.5, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 118, 110);
    doc.text('TOTAL NETO A PERCIBIR:', summaryBoxX + 4, y + 20);
    doc.text(formatCurrency(stats.totalNet, sym), summaryBoxX + summaryBoxW - 4, y + 20, { align: 'right' });
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 118, 110);
    doc.text('TOTAL INGRESOS:', summaryBoxX + 4, y + 9);
    doc.text(formatCurrency(stats.totalGross, sym), summaryBoxX + summaryBoxW - 4, y + 9, { align: 'right' });
  }

  // Page numbers footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Jornada · Control de Horas e Ingresos — ${periodTitle}`,
      margin,
      pageHeight - 10
    );
    doc.text(`Página ${i} de ${pageCount}`, pageWidth - margin, pageHeight - 10, {
      align: 'right',
    });
  }

  const safeMonth = monthLabel.toLowerCase().replace(/\s+/g, '_');
  const filename = `Jornada_${safeMonth}_${stats.year}.pdf`;

  return {
    filename,
    download: () => {
      doc.save(filename);
    },
    share: async () => {
      try {
        const blob = doc.output('blob');
        const file = new File([blob], filename, { type: 'application/pdf' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Desglose ${periodTitle}`,
            text: `Informe mensual de horas e ingresos (${periodTitle}): ${formatHours(stats.totalHours)} · ${formatCurrency(hasRetention ? stats.totalNet : stats.totalGross, sym)}`,
            files: [file],
          });
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    getBlobUrl: () => {
      const blob = doc.output('blob');
      return URL.createObjectURL(blob);
    },
  };
}
