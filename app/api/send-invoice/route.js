import { Resend } from 'resend';
import { NextResponse } from 'next/server';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request) {
  try {
    const { to, subject, html, pdfBase64, invoiceNumber, replyTo } = await request.json();

    if (!to || !subject || !html) {
      return NextResponse.json(
        { error: 'Missing required fields: to, subject, html' },
        { status: 400 }
      );
    }

    const attachments = [];
    if (pdfBase64) {
      attachments.push({
        filename: `invoice-${invoiceNumber || 'document'}.pdf`,
        content: pdfBase64,
      });
    }

    const { data, error } = await resend.emails.send({
      from: `EasyInvoice <${process.env.RESEND_FROM_EMAIL}>`,
      to: [to],
      replyTo: replyTo || process.env.RESEND_FROM_EMAIL,
      subject,
      html,
      attachments,
    });

    if (error) {
      console.error('Resend error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: data?.id });
  } catch (err) {
    console.error('Send invoice error:', err);
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}