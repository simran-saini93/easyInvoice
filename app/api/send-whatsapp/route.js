// app/api/send-whatsapp/route.js
// No Twilio - uses WhatsApp deep link approach

import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { phoneNumber, invoiceNumber, amount, currency, dueDate } = await request.json();

    if (!phoneNumber || !invoiceNumber) {
      return NextResponse.json({ error: "Missing phoneNumber or invoiceNumber" }, { status: 400 });
    }

    const clean = phoneNumber.replace(/[^0-9+]/g, "");
    const message = encodeURIComponent(
      `Hi! Your invoice *${invoiceNumber}* is ready.\n\n*Amount Due:* ${currency || "USD"} ${amount || "0.00"}${dueDate ? `\n*Due Date:* ${dueDate}` : ""}\n\nThank you for your business!`
    );
    const url = `https://wa.me/${clean}?text=${message}`;

    return NextResponse.json({ success: true, url });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ status: "ok", method: "deep-link" });
}
