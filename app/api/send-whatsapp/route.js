/**
 * WhatsApp Sending API Route (Twilio)
 * Place this in: app/api/send-whatsapp/route.js
 * 
 * Required: npm install twilio
 * Required env: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_NUMBER
 * 
 * Note: This is OPTIONAL - only needed if using WhatsApp Business API
 * For simple WhatsApp sharing, use the deep link method (no API needed)
 */

import { NextResponse } from 'next/server';

// Only import twilio if credentials exist
let twilioClient = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  const twilio = require('twilio');
  twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
}

export async function POST(request) {
  try {
    // Check if Twilio is configured
    if (!twilioClient) {
      return NextResponse.json(
        { error: 'WhatsApp Business API is not configured. Add Twilio credentials to .env.local' },
        { status: 503 }
      );
    }

    const { phoneNumber, invoiceNumber, amount, currency, pdfUrl } = await request.json();

    // Validate required fields
    if (!phoneNumber || !invoiceNumber) {
      return NextResponse.json(
        { error: 'Missing required fields: phoneNumber, invoiceNumber' },
        { status: 400 }
      );
    }

    // Format phone number (must start with whatsapp:)
    const formattedPhone = phoneNumber.startsWith('whatsapp:')
      ? phoneNumber
      : `whatsapp:${phoneNumber}`;

    const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886';

    // Construct message
    const messageBody = `Hi! Your invoice ${invoiceNumber} is ready.

*Amount Due:* ${currency || '$'}${amount || '0.00'}

${pdfUrl ? `View invoice: ${pdfUrl}` : 'Please contact us for payment details.'}

Thank you for your business!`;

    // Send WhatsApp message via Twilio
    const message = await twilioClient.messages.create({
      from: fromNumber,
      to: formattedPhone,
      body: messageBody,
      // Optional: Include PDF as media
      // mediaUrl: pdfUrl ? [pdfUrl] : undefined,
    });

    return NextResponse.json({
      success: true,
      messageId: message.sid,
      status: message.status,
    });
  } catch (error) {
    console.error('WhatsApp send error:', error);
    
    // Handle specific Twilio errors
    if (error.code === 21608) {
      return NextResponse.json(
        { error: 'Phone number is not a valid WhatsApp number' },
        { status: 400 }
      );
    }
    
    if (error.code === 21211) {
      return NextResponse.json(
        { error: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Failed to send WhatsApp message' },
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  const isConfigured = !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_WHATSAPP_NUMBER
  );

  return NextResponse.json({
    status: 'ok',
    configured: isConfigured,
    message: isConfigured
      ? 'WhatsApp Business API is configured'
      : 'WhatsApp Business API requires Twilio credentials in .env.local',
  });
}