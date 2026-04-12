/**
 * Email Delivery
 * Send invoices via email using Resend API
 */

/**
 * Send invoice via email with PDF attachment
 * @param {object} params - Email parameters
 * @param {string} params.to - Recipient email
 * @param {string} params.invoiceNumber - Invoice number
 * @param {Blob} params.pdfBlob - PDF blob
 * @param {string} params.businessName - Sender business name
 * @param {string} params.amount - Invoice amount
 * @param {string} params.currency - Currency symbol
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function sendInvoiceEmail({
  to,
  invoiceNumber,
  pdfBlob,
  businessName,
  amount,
  currency = "$",
}) {
  try {
    // Convert PDF blob to base64
    const pdfBase64 = await blobToBase64(pdfBlob);

    // Call your backend API route
    const response = await fetch("/api/send-invoice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to,
        invoiceNumber,
        pdfBase64,
        businessName,
        amount,
        currency,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to send email");
    }

    return { success: true, messageId: result.id };
  } catch (error) {
    console.error("Send email error:", error);
    return {
      success: false,
      error: error.message || "Failed to send email",
    };
  }
}

/**
 * Convert blob to base64
 * @param {Blob} blob - Blob object
 * @returns {Promise<string>} Base64 string
 */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      // Remove data URL prefix
      const base64 = reader.result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// ============================================
// BACKEND API ROUTE (for reference)
// Create this file: app/api/send-invoice/route.js
// ============================================

/*
import { Resend } from 'resend';
import { NextResponse } from 'next/server';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request) {
  try {
    const { to, invoiceNumber, pdfBase64, businessName, amount, currency } = await request.json();

    // Send email with Resend
    const { data, error } = await resend.emails.send({
      from: `${businessName} <invoices@yourdomain.com>`, // Use your verified domain
      to: [to],
      subject: `Invoice ${invoiceNumber} from ${businessName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Invoice ${invoiceNumber}</h2>
          <p>Dear Customer,</p>
          <p>Please find attached your invoice from <strong>${businessName}</strong>.</p>
          
          <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; font-size: 14px; color: #64748b;">Invoice Number:</p>
            <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: bold;">${invoiceNumber}</p>
            
            <p style="margin: 20px 0 0 0; font-size: 14px; color: #64748b;">Amount Due:</p>
            <p style="margin: 5px 0 0 0; font-size: 24px; font-weight: bold; color: #2563eb;">${currency}${amount}</p>
          </div>
          
          <p>If you have any questions, please don't hesitate to contact us.</p>
          
          <p style="margin-top: 30px; color: #64748b; font-size: 12px;">
            This is an automated email from ${businessName}.<br/>
            Please do not reply to this email.
          </p>
        </div>
      `,
      attachments: [
        {
          filename: `${invoiceNumber}.pdf`,
          content: pdfBase64,
        },
      ],
    });

    if (error) {
      console.error('Resend error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, id: data.id });
  } catch (error) {
    console.error('Send invoice email error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send email' },
      { status: 500 }
    );
  }
}
*/