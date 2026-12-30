import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from '@react-pdf/renderer';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* --------------------- 1. Digital Certificate PDF --------------------- */
const certStyles = StyleSheet.create({
  page: {
    padding: 36,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
  },
  frame: {
    flex: 1,
    borderWidth: 3,
    borderColor: '#5b21b6',
    borderRadius: 8,
    padding: 32,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  innerFrame: {
    flex: 1,
    width: '100%',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    borderRadius: 4,
    padding: 28,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 14,
    fontWeight: 700,
    color: '#4c1d95',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  eyebrow: {
    fontSize: 11,
    color: '#6d28d9',
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginTop: 6,
  },
  heading: {
    fontSize: 30,
    fontWeight: 700,
    color: '#0f172a',
    marginTop: 12,
  },
  sub: {
    fontSize: 12,
    color: '#475569',
    marginTop: 8,
  },
  student: {
    fontSize: 28,
    fontWeight: 700,
    color: '#4c1d95',
    marginTop: 14,
    marginBottom: 8,
  },
  course: {
    fontSize: 18,
    fontWeight: 700,
    color: '#1e1b4b',
    marginTop: 6,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 14,
    marginTop: 20,
  },
  metaBlock: {
    width: '32%',
  },
  metaLabel: {
    fontSize: 8,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  metaValue: {
    fontSize: 10,
    fontWeight: 700,
    color: '#0f172a',
    marginTop: 3,
  },
  verifyText: {
    fontSize: 8.5,
    color: '#64748b',
    marginTop: 10,
    textAlign: 'center',
  },
});

export interface CertificatePdfData {
  studentName: string;
  courseTitle: string;
  certId: string;
  issuedDate: string;
  overallScore?: number;
  verifyUrl: string;
}

export async function downloadCertificatePdf(data: CertificatePdfData) {
  const doc = (
    <Document title={`MaVionix Certificate - ${data.certId}`}>
      <Page size="A4" orientation="landscape" style={certStyles.page}>
        <View style={certStyles.frame}>
          <View style={certStyles.innerFrame}>
            <View style={{ alignItems: 'center' }}>
              <Text style={certStyles.brand}>MaVionix India Private Limited</Text>
              <Text style={certStyles.eyebrow}>AI Academy · Official Credential</Text>
              <Text style={certStyles.heading}>Certificate of Completion</Text>
            </View>

            <View style={{ alignItems: 'center', marginVertical: 12 }}>
              <Text style={certStyles.sub}>This is to certify that</Text>
              <Text style={certStyles.student}>{data.studentName}</Text>
              <Text style={certStyles.sub}>
                has successfully completed the structured 12-week programme in
              </Text>
              <Text style={certStyles.course}>{data.courseTitle}</Text>
              {data.overallScore != null && (
                <Text style={[certStyles.sub, { marginTop: 10 }]}>
                  Overall Weighted Score: {data.overallScore}%
                </Text>
              )}
            </View>

            <View style={{ width: '100%' }}>
              <View style={certStyles.metaRow}>
                <View style={certStyles.metaBlock}>
                  <Text style={certStyles.metaLabel}>Certificate ID</Text>
                  <Text style={certStyles.metaValue}>{data.certId}</Text>
                </View>
                <View style={[certStyles.metaBlock, { alignItems: 'center' }]}>
                  <Text style={certStyles.metaLabel}>Issued Date</Text>
                  <Text style={certStyles.metaValue}>{data.issuedDate}</Text>
                </View>
                <View style={[certStyles.metaBlock, { alignItems: 'flex-end' }]}>
                  <Text style={certStyles.metaLabel}>Authorized Signatory</Text>
                  <Text style={certStyles.metaValue}>Maanya Tyagi, Founder</Text>
                </View>
              </View>
              <Text style={certStyles.verifyText}>Verify online: {data.verifyUrl}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
  const blob = await pdf(doc).toBlob();
  triggerBlobDownload(blob, `${data.certId}.pdf`);
}

/* --------------------- 2. Academic Report Card PDF --------------------- */
const reportStyles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Helvetica', backgroundColor: '#ffffff', color: '#0f172a' },
  header: { borderBottomWidth: 2, borderBottomColor: '#5b21b6', paddingBottom: 10, marginBottom: 14 },
  brand: { fontSize: 10, fontWeight: 700, color: '#6d28d9', textTransform: 'uppercase', letterSpacing: 1.5 },
  title: { fontSize: 18, fontWeight: 700, color: '#0f172a', marginTop: 3 },
  sub: { fontSize: 9, color: '#64748b', marginTop: 2 },
  infoGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  infoItem: { width: '24%' },
  label: { fontSize: 7.5, color: '#64748b', textTransform: 'uppercase' },
  value: { fontSize: 9.5, fontWeight: 700, marginTop: 2 },
  secTitle: { fontSize: 9, fontWeight: 700, color: '#4c1d95', textTransform: 'uppercase', letterSpacing: 1, marginTop: 10, marginBottom: 6 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#cbd5e1', paddingVertical: 5, paddingHorizontal: 6 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingVertical: 4.5, paddingHorizontal: 6 },
  th: { fontSize: 7.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase' },
  td: { fontSize: 8.5, color: '#1e293b' },
  footer: { marginTop: 16, borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 8, fontSize: 8, color: '#64748b' },
});

export interface ReportCardPdfData {
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  enrollmentRef: string;
  cohortStart: string;
  overallWeighted: number;
  statusLabel: string;
  gradeRows: Array<{ label: string; weight: string; raw: number; weighted: number }>;
  weekRows: Array<{ week: string; title: string; lessons: string; quiz: string; practice: string; marks: string }>;
}

export async function downloadReportCardPdf(data: ReportCardPdfData) {
  const doc = (
    <Document title={`MaVionix Report Card - ${data.studentName}`}>
      <Page size="A4" style={reportStyles.page}>
        <View style={reportStyles.header}>
          <Text style={reportStyles.brand}>MaVionix India Private Limited · Academic Report Card</Text>
          <Text style={reportStyles.title}>{data.courseTitle}</Text>
          <Text style={reportStyles.sub}>
            Status: {data.statusLabel} · Overall Weighted Grade: {data.overallWeighted}% / 100%
          </Text>
        </View>

        <View style={reportStyles.infoGrid}>
          <View style={reportStyles.infoItem}>
            <Text style={reportStyles.label}>Learner Name</Text>
            <Text style={reportStyles.value}>{data.studentName}</Text>
          </View>
          <View style={reportStyles.infoItem}>
            <Text style={reportStyles.label}>Email</Text>
            <Text style={reportStyles.value}>{data.studentEmail}</Text>
          </View>
          <View style={reportStyles.infoItem}>
            <Text style={reportStyles.label}>Enrollment Ref</Text>
            <Text style={reportStyles.value}>{data.enrollmentRef}</Text>
          </View>
          <View style={reportStyles.infoItem}>
            <Text style={reportStyles.label}>Cohort Start (IST)</Text>
            <Text style={reportStyles.value}>{data.cohortStart}</Text>
          </View>
        </View>

        <Text style={reportStyles.secTitle}>Weighted Gradebook</Text>
        <View style={reportStyles.tableHeader}>
          <Text style={[reportStyles.th, { width: '50%' }]}>Assessment</Text>
          <Text style={[reportStyles.th, { width: '16%', textAlign: 'right' }]}>Weight</Text>
          <Text style={[reportStyles.th, { width: '17%', textAlign: 'right' }]}>Score</Text>
          <Text style={[reportStyles.th, { width: '17%', textAlign: 'right' }]}>Weighted</Text>
        </View>
        {data.gradeRows.map((g) => (
          <View key={g.label} style={reportStyles.tableRow}>
            <Text style={[reportStyles.td, { width: '50%' }]}>{g.label}</Text>
            <Text style={[reportStyles.td, { width: '16%', textAlign: 'right' }]}>{g.weight}</Text>
            <Text style={[reportStyles.td, { width: '17%', textAlign: 'right' }]}>{g.raw}%</Text>
            <Text style={[reportStyles.td, { width: '17%', textAlign: 'right', fontWeight: 700 }]}>{g.weighted}%</Text>
          </View>
        ))}

        <Text style={[reportStyles.secTitle, { marginTop: 14 }]}>12-Week Performance Breakdown</Text>
        <View style={reportStyles.tableHeader}>
          <Text style={[reportStyles.th, { width: '8%' }]}>Wk</Text>
          <Text style={[reportStyles.th, { width: '40%' }]}>Module / Topic</Text>
          <Text style={[reportStyles.th, { width: '12%', textAlign: 'center' }]}>Lessons</Text>
          <Text style={[reportStyles.th, { width: '12%', textAlign: 'center' }]}>Quiz</Text>
          <Text style={[reportStyles.th, { width: '16%' }]}>Practice</Text>
          <Text style={[reportStyles.th, { width: '12%', textAlign: 'right' }]}>Marks</Text>
        </View>
        {data.weekRows.map((w) => (
          <View key={w.week} style={reportStyles.tableRow}>
            <Text style={[reportStyles.td, { width: '8%', fontWeight: 700 }]}>{w.week}</Text>
            <Text style={[reportStyles.td, { width: '40%' }]}>{w.title}</Text>
            <Text style={[reportStyles.td, { width: '12%', textAlign: 'center' }]}>{w.lessons}</Text>
            <Text style={[reportStyles.td, { width: '12%', textAlign: 'center' }]}>{w.quiz}</Text>
            <Text style={[reportStyles.td, { width: '16%' }]}>{w.practice}</Text>
            <Text style={[reportStyles.td, { width: '12%', textAlign: 'right', fontWeight: 700 }]}>{w.marks}</Text>
          </View>
        ))}

        <Text style={reportStyles.footer}>
          Generated by MaVionix India Private Limited · Passing threshold: 70% overall + Mid-Term + Final Exam + approved Capstone.
        </Text>
      </Page>
    </Document>
  );
  const blob = await pdf(doc).toBlob();
  triggerBlobDownload(blob, `MaVionix-Report-Card-${data.enrollmentRef || 'learner'}.pdf`);
}

/* --------------------- 3. Payment Receipt PDF --------------------- */
export interface ReceiptPdfData {
  referenceId: string;
  orderId?: string;
  dateLabel: string;
  studentEmail: string;
  courseTitle: string;
  amountInr: number;
  mrpInr?: number;
  modeLabel: string;
  statusLabel: string;
}

export async function downloadReceiptPdf(data: ReceiptPdfData) {
  const mrp = data.mrpInr && data.mrpInr > data.amountInr ? data.mrpInr : data.amountInr;
  const discount = Math.max(0, mrp - data.amountInr);
  const doc = (
    <Document title={`MaVionix Receipt - ${data.referenceId}`}>
      <Page size="A4" style={reportStyles.page}>
        <View style={reportStyles.header}>
          <Text style={reportStyles.brand}>MaVionix India Private Limited</Text>
          <Text style={reportStyles.title}>Enrollment &amp; Payment Receipt</Text>
          <Text style={reportStyles.sub}>Reference: {data.referenceId} · Date: {data.dateLabel}</Text>
        </View>

        <View style={{ marginBottom: 16 }}>
          <Text style={reportStyles.label}>Account Email</Text>
          <Text style={reportStyles.value}>{data.studentEmail}</Text>
          {data.orderId && (
            <>
              <Text style={[reportStyles.label, { marginTop: 8 }]}>Gateway Order ID</Text>
              <Text style={reportStyles.value}>{data.orderId}</Text>
            </>
          )}
        </View>

        <View style={reportStyles.tableHeader}>
          <Text style={[reportStyles.th, { width: '58%' }]}>Course / Item</Text>
          <Text style={[reportStyles.th, { width: '20%' }]}>Status</Text>
          <Text style={[reportStyles.th, { width: '22%', textAlign: 'right' }]}>Amount (INR)</Text>
        </View>
        <View style={reportStyles.tableRow}>
          <Text style={[reportStyles.td, { width: '58%', fontWeight: 700 }]}>{data.courseTitle}</Text>
          <Text style={[reportStyles.td, { width: '20%' }]}>{data.statusLabel}</Text>
          <Text style={[reportStyles.td, { width: '22%', textAlign: 'right' }]}>Rs. {mrp.toLocaleString('en-IN')}</Text>
        </View>
        {discount > 0 && (
          <View style={reportStyles.tableRow}>
            <Text style={[reportStyles.td, { width: '78%' }]}>Launch Discount</Text>
            <Text style={[reportStyles.td, { width: '22%', textAlign: 'right' }]}>-Rs. {discount.toLocaleString('en-IN')}</Text>
          </View>
        )}
        <View style={[reportStyles.tableRow, { backgroundColor: '#f5f3ff' }]}>
          <Text style={[reportStyles.td, { width: '78%', fontWeight: 700 }]}>Total Paid ({data.modeLabel})</Text>
          <Text style={[reportStyles.td, { width: '22%', textAlign: 'right', fontWeight: 700 }]}>
            Rs. {data.amountInr.toLocaleString('en-IN')}
          </Text>
        </View>

        <Text style={reportStyles.footer}>
          Official receipt issued by MaVionix India Private Limited · Support: contactmavionix@gmail.com · www.mavionix.in
        </Text>
      </Page>
    </Document>
  );
  const blob = await pdf(doc).toBlob();
  triggerBlobDownload(blob, `MaVionix-Receipt-${data.referenceId}.pdf`);
}
