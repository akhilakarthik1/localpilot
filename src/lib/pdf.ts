import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import type { Business, Customer, Invoice, Order } from '@/types'
import { formatDate, formatINR, formatQty } from './utils'

function pdfMoney(value: number): string {
  return formatINR(value).replace('₹', 'Rs. ')
}

function hexToRgb(hex: string): [number, number, number] {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!match) return [79, 70, 229]
  return [Number.parseInt(match[1], 16), Number.parseInt(match[2], 16), Number.parseInt(match[3], 16)]
}

export interface InvoicePdfInput {
  invoice: Invoice
  order: Order
  business: Business
  customer?: Customer | null
}

export function buildInvoicePdf({ invoice, order, business, customer }: InvoicePdfInput): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 42
  const brand = hexToRgb(business.brandColor)
  const balance = Math.max(invoice.total - invoice.paidAmount, 0)

  // Header band
  doc.setFillColor(brand[0], brand[1], brand[2])
  doc.rect(0, 0, pageWidth, 108, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(19)
  doc.text(business.name, margin, 44)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  const addressLine = [business.address, business.city, business.state, business.pincode]
    .filter(Boolean)
    .join(', ')
  doc.text(addressLine || business.city || '', margin, 60, { maxWidth: 300 })
  doc.text(
    [business.phone, business.email].filter(Boolean).join('  ·  '),
    margin,
    76,
  )
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.text('INVOICE', pageWidth - margin, 46, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(invoice.invoiceNumber, pageWidth - margin, 62, { align: 'right' })
  doc.text(`Order ${order.orderNumber}`, pageWidth - margin, 76, { align: 'right' })

  // Meta
  doc.setTextColor(71, 85, 105)
  doc.setFontSize(8)
  doc.text('BILLED TO', margin, 134)
  doc.text('INVOICE DATE', pageWidth / 2, 134)
  doc.text('DUE DATE', pageWidth - margin, 134, { align: 'right' })

  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  const billedTo = invoice.customerName || order.customerName || 'Walk-in customer'
  doc.text(billedTo, margin, 149, { maxWidth: pageWidth / 2 - margin - 16 })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  const customerLines = [
    customer?.phone,
    customer?.address,
    customer?.gstin ? `GSTIN: ${customer.gstin}` : '',
  ].filter(Boolean) as string[]
  if (customerLines.length) {
    doc.setTextColor(100, 116, 139)
    doc.text(customerLines, margin, 162, { maxWidth: pageWidth / 2 - margin - 16 })
  }

  doc.setTextColor(15, 23, 42)
  doc.text(formatDate(invoice.issueDate), pageWidth / 2, 149)
  doc.text(invoice.dueDate ? formatDate(invoice.dueDate) : 'On receipt', pageWidth - margin, 149, {
    align: 'right',
  })

  if (business.gstin) {
    doc.setTextColor(100, 116, 139)
    doc.setFontSize(8)
    doc.text(`GSTIN: ${business.gstin}`, pageWidth - margin, 166, { align: 'right' })
  }

  // Items
  autoTable(doc, {
    startY: customerLines.length ? 188 : 180,
    margin: { left: margin, right: margin },
    head: [['#', 'Description', 'Qty', 'Rate', 'Amount']],
    body: order.items.map((item, index) => [
      String(index + 1),
      item.name,
      formatQty(item.quantity),
      pdfMoney(item.unitPrice),
      pdfMoney(item.total),
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 7,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [248, 250, 252],
      textColor: [71, 85, 105],
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 28, halign: 'center' },
      2: { cellWidth: 52, halign: 'right' },
      3: { cellWidth: 82, halign: 'right' },
      4: { cellWidth: 90, halign: 'right' },
    },
    alternateRowStyles: { fillColor: [250, 251, 255] },
  })

  // Totals
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let y = ((doc as any).lastAutoTable?.finalY as number | undefined) ?? 320
  y += 18
  const boxX = pageWidth - margin - 230
  const rows: [string, string][] = [
    ['Subtotal', pdfMoney(invoice.subtotal)],
    ...(invoice.discount > 0 ? [['Discount', `- ${pdfMoney(invoice.discount)}`] as [string, string]] : []),
    ...(invoice.taxAmount > 0
      ? [[`GST (${invoice.taxRate}%)`, pdfMoney(invoice.taxAmount)] as [string, string]]
      : []),
    ['Total', pdfMoney(invoice.total)],
    ['Paid', pdfMoney(invoice.paidAmount)],
    ['Balance due', pdfMoney(balance)],
  ]
  rows.forEach(([label, value], index) => {
    const isTotal = label === 'Total'
    const isBalance = label === 'Balance due'
    if (isBalance) {
      doc.setFillColor(248, 250, 252)
      doc.rect(boxX - 10, y - 10, 240, 22, 'F')
    }
    doc.setFont('helvetica', isTotal || isBalance ? 'bold' : 'normal')
    doc.setFontSize(isTotal || isBalance ? 10 : 9)
    doc.setTextColor(isBalance ? 190 : 71, isBalance && balance > 0 ? 18 : 85, isBalance && balance > 0 ? 60 : 105)
    doc.text(label, boxX, y)
    doc.setTextColor(15, 23, 42)
    doc.text(value, pageWidth - margin, y, { align: 'right' })
    y += isTotal ? 21 : 16
    if (index === rows.length - 1) y += 4
  })

  // Payment status chip
  const statusText =
    balance <= 0 ? 'PAID IN FULL' : invoice.paidAmount > 0 ? 'PARTIALLY PAID' : 'PAYMENT DUE'
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  if (balance <= 0) doc.setTextColor(5, 150, 105)
  else if (invoice.paidAmount > 0) doc.setTextColor(217, 119, 6)
  else doc.setTextColor(225, 29, 72)
  doc.text(statusText, margin, y + 4)

  // Notes + UPI
  let noteY = y + 34
  if (business.upiId && balance > 0) {
    doc.setTextColor(71, 85, 105)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.text('PAY VIA UPI', margin, noteY)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(15, 23, 42)
    doc.text(business.upiId, margin, noteY + 13)
    noteY += 32
  }
  if (invoice.notes) {
    doc.setTextColor(71, 85, 105)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.text('NOTES', margin, noteY)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(71, 85, 105)
    doc.text(invoice.notes, margin, noteY + 12, { maxWidth: pageWidth - margin * 2 })
  }

  // Footer
  doc.setDrawColor(226, 232, 240)
  doc.line(margin, 780, pageWidth - margin, 780)
  doc.setFontSize(8)
  doc.setTextColor(148, 163, 184)
  doc.text('Thank you for your business!', margin, 795)
  doc.text('Generated with LocalPilot', pageWidth - margin, 795, { align: 'right' })

  return doc
}

export function downloadInvoicePdf(input: InvoicePdfInput) {
  const doc = buildInvoicePdf(input)
  doc.save(`${input.invoice.invoiceNumber}.pdf`)
}
