import jsPDF from 'jspdf';
import type { Quote, Address, InventoryItem } from '../types';
import { formatMinutesToHours, formatDate } from './formatting';

function formatAddress(address: Address | undefined): string {
  if (!address || !address.street) return '';
  const parts = [address.street];
  if (address.unit) parts.push(address.unit);
  const country = address.country || 'Canada';
  parts.push(`${address.city}, ${address.state} ${address.zipCode}, ${country}`);
  return parts.join(', ');
}

function formatJobDateTime(date: string | undefined, time: string | undefined): string {
  if (!date) return '';

  const dateObj = new Date(date + 'T12:00:00');
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (!time) return formattedDate;

  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  const formattedTime = `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`;

  return `${formattedDate} at ${formattedTime}`;
}

function getItemDisplay(item: InventoryItem): string {
  return item.presetName || item.customDescription || 'Unknown';
}

export function generateQuotePDF(quote: Quote): void {
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  let yPosition = 20;

  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30);
  doc.text('SMOOTH MOVES', margin, yPosition);

  yPosition += 10;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100);
  doc.text('Moving Time Estimate', margin, yPosition);

  yPosition += 10;
  doc.setFontSize(10);
  doc.text(`Quote ID: ${quote.id.substring(0, 8).toUpperCase()}`, margin, yPosition);
  doc.text(`Created: ${formatDate(quote.created_at)}`, pageWidth - margin - 50, yPosition, {
    align: 'right',
  });

  yPosition += 10;
  doc.setDrawColor(50);
  doc.setLineWidth(0.5);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);
  doc.setLineWidth(0.2);

  yPosition += 10;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0);
  doc.text('Customer Information', margin, yPosition);

  yPosition += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  if (quote.customer_name) {
    doc.text(`Name: ${quote.customer_name}`, margin, yPosition);
    yPosition += 6;
  }
  if (quote.customer_email) {
    doc.text(`Email: ${quote.customer_email}`, margin, yPosition);
    yPosition += 6;
  }
  if (quote.customer_phone) {
    doc.text(`Phone: ${quote.customer_phone}`, margin, yPosition);
    yPosition += 6;
  }

  if (quote.job_date) {
    yPosition += 4;
    doc.setFont('helvetica', 'bold');
    doc.text('Scheduled:', margin, yPosition);
    yPosition += 6;
    doc.setFont('helvetica', 'normal');
    doc.text(formatJobDateTime(quote.job_date, quote.job_time), margin, yPosition);
    yPosition += 6;
  }

  const originAddress = formatAddress(quote.inputs.originAddress);
  const destAddress = formatAddress(quote.inputs.destinationAddress);

  if (originAddress || destAddress) {
    yPosition += 10;
    doc.setDrawColor(200);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);

    yPosition += 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Locations', margin, yPosition);

    yPosition += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    if (originAddress) {
      doc.setFont('helvetica', 'bold');
      doc.text('From:', margin, yPosition);
      doc.setFont('helvetica', 'normal');
      yPosition += 6;
      const splitOrigin = doc.splitTextToSize(originAddress, pageWidth - 2 * margin);
      doc.text(splitOrigin, margin, yPosition);
      yPosition += splitOrigin.length * 5 + 4;
    }

    if (destAddress) {
      doc.setFont('helvetica', 'bold');
      doc.text('To:', margin, yPosition);
      doc.setFont('helvetica', 'normal');
      yPosition += 6;
      const splitDest = doc.splitTextToSize(destAddress, pageWidth - 2 * margin);
      doc.text(splitDest, margin, yPosition);
      yPosition += splitDest.length * 5;
    }
  }

  yPosition += 10;
  doc.setDrawColor(200);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);

  yPosition += 10;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Time Estimates', margin, yPosition);

  yPosition += 10;
  doc.setFillColor(220, 252, 220);
  doc.rect(margin, yPosition, 50, 20, 'F');
  doc.setFontSize(9);
  doc.setTextColor(0);
  doc.text('Low Estimate', margin + 25, yPosition + 6, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(
    formatMinutesToHours(quote.results.lowEstimateMinutes),
    margin + 25,
    yPosition + 14,
    { align: 'center' }
  );

  doc.setFillColor(220, 240, 255);
  doc.rect(margin + 55, yPosition, 50, 20, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Likely Estimate', margin + 80, yPosition + 6, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(
    formatMinutesToHours(quote.results.likelyEstimateMinutes),
    margin + 80,
    yPosition + 14,
    { align: 'center' }
  );

  doc.setFillColor(255, 240, 220);
  doc.rect(margin + 110, yPosition, 50, 20, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('High Estimate', margin + 135, yPosition + 6, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(
    formatMinutesToHours(quote.results.highEstimateMinutes),
    margin + 135,
    yPosition + 14,
    { align: 'center' }
  );

  yPosition += 30;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Crew Size: ${quote.inputs.crewSize} people`, margin, yPosition);
  doc.text(`Total Crew Hours: ${quote.results.crewHours}`, margin + 80, yPosition);

  yPosition += 15;
  doc.setDrawColor(200);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);

  yPosition += 10;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Time Breakdown', margin, yPosition);

  yPosition += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const breakdown = [
    { label: 'Travel Time', value: quote.breakdown.travel },
    { label: 'Base Setup', value: quote.breakdown.baseSetup },
    { label: 'Inventory Handling', value: quote.breakdown.inventory },
    { label: 'Bedroom Baseline', value: quote.breakdown.bedrooms },
    { label: 'Origin Access', value: quote.breakdown.originAccess },
    { label: 'Destination Access', value: quote.breakdown.destinationAccess },
    { label: 'Additional Services', value: quote.breakdown.services },
    { label: 'Specialty Items', value: quote.breakdown.specialtyItems },
  ].filter((item) => item.value > 0);

  breakdown.forEach((item) => {
    const percentage = Math.round((item.value / quote.breakdown.total) * 100);
    doc.text(item.label, margin, yPosition);
    doc.text(
      `${formatMinutesToHours(item.value)} (${percentage}%)`,
      pageWidth - margin,
      yPosition,
      { align: 'right' }
    );
    yPosition += 6;
  });

  yPosition += 4;
  doc.setFont('helvetica', 'bold');
  doc.text('Total Time', margin, yPosition);
  doc.text(formatMinutesToHours(quote.breakdown.total), pageWidth - margin, yPosition, {
    align: 'right',
  });

  yPosition += 15;
  doc.setDrawColor(200);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);

  yPosition += 10;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Job Details', margin, yPosition);

  yPosition += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const jobDetails = [
    `Bedrooms: ${quote.inputs.bedrooms}`,
    `Boxes: ${quote.inputs.boxes}`,
    `Large Furniture: ${quote.inputs.largeFurniture}`,
    `Appliances: ${quote.inputs.appliances}`,
  ];

  if (quote.inputs.specialtyItems > 0) {
    jobDetails.push(`Specialty Items: ${quote.inputs.specialtyItems}`);
  }

  jobDetails.forEach((detail) => {
    doc.text(detail, margin, yPosition);
    yPosition += 6;
  });

  const hasFurnitureDetails = quote.inputs.detailedFurniture && quote.inputs.detailedFurniture.length > 0;
  const hasApplianceDetails = quote.inputs.detailedAppliances && quote.inputs.detailedAppliances.length > 0;
  const hasSpecialtyDetails = quote.inputs.detailedSpecialtyItems && quote.inputs.detailedSpecialtyItems.length > 0;

  if (hasFurnitureDetails || hasApplianceDetails || hasSpecialtyDetails) {
    yPosition += 10;

    if (yPosition > 240) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setDrawColor(200);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);

    yPosition += 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Detailed Inventory', margin, yPosition);

    yPosition += 8;
    doc.setFontSize(10);

    if (hasFurnitureDetails) {
      doc.setFont('helvetica', 'bold');
      doc.text('Furniture:', margin, yPosition);
      yPosition += 6;
      doc.setFont('helvetica', 'normal');
      quote.inputs.detailedFurniture!.forEach((item) => {
        doc.text(`  - ${getItemDisplay(item)} (x${item.quantity})`, margin, yPosition);
        yPosition += 5;
      });
      yPosition += 3;
    }

    if (hasApplianceDetails) {
      doc.setFont('helvetica', 'bold');
      doc.text('Appliances:', margin, yPosition);
      yPosition += 6;
      doc.setFont('helvetica', 'normal');
      quote.inputs.detailedAppliances!.forEach((item) => {
        doc.text(`  - ${getItemDisplay(item)} (x${item.quantity})`, margin, yPosition);
        yPosition += 5;
      });
      yPosition += 3;
    }

    if (hasSpecialtyDetails) {
      doc.setFont('helvetica', 'bold');
      doc.text('Specialty Items:', margin, yPosition);
      yPosition += 6;
      doc.setFont('helvetica', 'normal');
      quote.inputs.detailedSpecialtyItems!.forEach((item) => {
        doc.text(`  - ${getItemDisplay(item)} (x${item.quantity})`, margin, yPosition);
        yPosition += 5;
      });
    }
  }

  yPosition += 5;
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Origin: Floor ${quote.inputs.originFloor}, ${
      quote.inputs.originHasElevator ? 'Has Elevator' : 'No Elevator'
    }`,
    margin,
    yPosition
  );
  yPosition += 6;
  doc.text(
    `Destination: Floor ${quote.inputs.destinationFloor}, ${
      quote.inputs.destinationHasElevator ? 'Has Elevator' : 'No Elevator'
    }`,
    margin,
    yPosition
  );

  if (quote.gemini_explanation) {
    yPosition += 15;
    if (yPosition > 220) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setDrawColor(200);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);

    yPosition += 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Expert Analysis', margin, yPosition);

    yPosition += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const splitText = doc.splitTextToSize(quote.gemini_explanation, pageWidth - 2 * margin);
    doc.text(splitText, margin, yPosition);
  }

  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setDrawColor(50);
  doc.setLineWidth(0.3);
  doc.line(margin, pageHeight - 25, pageWidth - margin, pageHeight - 25);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50);
  doc.text('SMOOTH MOVES', margin, pageHeight - 18);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120);
  doc.text(
    'This is an estimate only. Actual time may vary based on conditions.',
    pageWidth - margin,
    pageHeight - 18,
    { align: 'right' }
  );

  const filename = `smooth-moves-quote-${quote.id.substring(0, 8)}-${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);
}
