/**
 * WhatsApp Delivery
 * Send invoices via WhatsApp using deep links or Business API
 */

/**
 * Send invoice via WhatsApp deep link (opens WhatsApp with pre-filled message)
 * @param {object} params - WhatsApp parameters
 * @param {string} params.phoneNumber - Recipient phone (with country code, e.g., +1234567890)
 * @param {string} params.invoiceNumber - Invoice number
 * @param {string} params.amount - Invoice amount
 * @param {string} params.currency - Currency symbol
 * @param {string} params.pdfUrl - Public URL to PDF (optional)
 * @returns {void} Opens WhatsApp
 */
export function sendViaWhatsAppLink({
  phoneNumber,
  invoiceNumber,
  amount,
  currency = "$",
  pdfUrl = null,
}) {
  // Remove any non-numeric characters except +
  const cleanPhone = phoneNumber.replace(/[^0-9+]/g, "");

  // Construct message
  let message = `Hi! Your invoice ${invoiceNumber} from our business is ready.

*Amount Due:* ${currency}${amount}

${pdfUrl ? `View your invoice: ${pdfUrl}` : "Please contact us for payment details."}

Thank you for your business!`;

  // URL encode the message
  const encodedMessage = encodeURIComponent(message);

  // WhatsApp deep link
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;

  // Open in new window
  window.open(whatsappUrl, "_blank");
}

/**
 * Send invoice via WhatsApp Business API (requires backend)
 * @param {object} params - API parameters
 * @param {string} params.phoneNumber - Recipient phone
 * @param {string} params.invoiceNumber - Invoice number
 * @param {string} params.amount - Invoice amount
 * @param {string} params.currency - Currency symbol
 * @param {string} params.pdfUrl - PDF URL
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function sendViaWhatsAppAPI({
  phoneNumber,
  invoiceNumber,
  amount,
  currency = "$",
  pdfUrl,
}) {
  try {
    // Call your backend API
    const response = await fetch("/api/send-whatsapp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phoneNumber,
        invoiceNumber,
        amount,
        currency,
        pdfUrl,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to send WhatsApp message");
    }

    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error("WhatsApp API error:", error);
    return {
      success: false,
      error: error.message || "Failed to send WhatsApp message",
    };
  }
}

/**
 * Format phone number for WhatsApp (ensure + and country code)
 * @param {string} phone - Phone number
 * @param {string} defaultCountryCode - Default country code (e.g., "+1")
 * @returns {string} Formatted phone
 */
export function formatPhoneForWhatsApp(phone, defaultCountryCode = "+1") {
  if (!phone) return "";

  // Remove all non-numeric characters
  let cleaned = phone.replace(/[^0-9]/g, "");

  // If doesn't start with country code, add default
  if (!phone.startsWith("+")) {
    // Remove leading 0 or 1 if present
    if (cleaned.startsWith("0")) {
      cleaned = cleaned.substring(1);
    } else if (cleaned.startsWith("1") && cleaned.length === 11) {
      // US number with leading 1
      cleaned = cleaned.substring(1);
    }

    return `${defaultCountryCode}${cleaned}`;
  }

  return `+${cleaned}`;
}

/**
 * Validate phone number for WhatsApp
 * @param {string} phone - Phone number
 * @returns {boolean} True if valid
 */
export function isValidWhatsAppNumber(phone) {
  if (!phone) return false;

  // Remove all non-numeric characters except +
  const cleaned = phone.replace(/[^0-9+]/g, "");

  // Must start with + and have at least 10 digits
  return cleaned.startsWith("+") && cleaned.length >= 11;
}

// ============================================
// BACKEND API ROUTE (for WhatsApp Business API)
// Create this file: app/api/send-whatsapp/route.js
// ============================================

/*
// Using Twilio WhatsApp Business API
import twilio from 'twilio';
import { NextResponse } from 'next/server';

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export async function POST(request) {
  try {
    const { phoneNumber, invoiceNumber, amount, currency, pdfUrl } = await request.json();

    // Send WhatsApp message via Twilio
    const message = await client.messages.create({
      from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`, // Your Twilio WhatsApp number
      to: `whatsapp:${phoneNumber}`,
      body: `Hi! Your invoice ${invoiceNumber} is ready.

*Amount Due:* ${currency}${amount}

View invoice: ${pdfUrl}

Thank you!`,
      // Optional: send PDF as media
      // mediaUrl: [pdfUrl],
    });

    return NextResponse.json({
      success: true,
      messageId: message.sid,
    });
  } catch (error) {
    console.error('WhatsApp send error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send WhatsApp message' },
      { status: 500 }
    );
  }
}
*/

// ============================================
// ALTERNATIVE: Using 360dialog WhatsApp Business API
// ============================================

/*
export async function POST(request) {
  try {
    const { phoneNumber, invoiceNumber, amount, currency, pdfUrl } = await request.json();

    const response = await fetch('https://waba.360dialog.io/v1/messages', {
      method: 'POST',
      headers: {
        'D360-API-KEY': process.env.DIALOG360_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: phoneNumber,
        type: 'template',
        template: {
          namespace: 'your_namespace',
          language: { code: 'en' },
          name: 'invoice_notification',
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: invoiceNumber },
                { type: 'text', text: `${currency}${amount}` },
              ],
            },
            {
              type: 'button',
              sub_type: 'url',
              index: 0,
              parameters: [{ type: 'text', text: pdfUrl }],
            },
          ],
        },
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Failed to send message');
    }

    return NextResponse.json({
      success: true,
      messageId: result.messages[0].id,
    });
  } catch (error) {
    console.error('WhatsApp send error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send WhatsApp message' },
      { status: 500 }
    );
  }
}
*/