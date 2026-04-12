import { NextResponse } from "next/server";

// ─── PDF Generation via Puppeteer ─────────────────────────────────────────────
// No browser reuse — each request gets a fresh browser to avoid detached frame
// errors. Slightly slower (~1-2s) but 100% reliable.

export async function POST(request) {
  let browser = null;

  try {
    const body = await request.json().catch(() => null);
    if (!body?.html) {
      return NextResponse.json({ error: "Missing html in request body" }, { status: 400 });
    }

    const { html, invoiceNumber } = body;

    const puppeteer = (await import("puppeteer")).default;

    browser = await puppeteer.launch({
      headless: "new",
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--no-first-run",
        "--disable-extensions",
      ],
    });

    const page = await browser.newPage();

    // Block unnecessary resources for speed
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      if (["stylesheet", "font", "media"].includes(req.resourceType())) {
        req.abort();
      } else {
        req.continue();
      }
    });

    await page.setContent(html, { waitUntil: "domcontentloaded", timeout: 25000 });
    await new Promise((r) => setTimeout(r, 300));

    const pdfBuffer = await page.pdf({
      format:          "A4",
      printBackground: true,
      margin:          { top: 0, right: 0, bottom: 0, left: 0 },
    });

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type":        "application/pdf",
        "Content-Disposition": `attachment; filename="${invoiceNumber || "invoice"}.pdf"`,
      },
    });

  } catch (err) {
    console.error("[generate-pdf] Error:", err.message);
    return NextResponse.json(
      { error: err.message || "PDF generation failed" },
      { status: 500 }
    );

  } finally {
    if (browser) browser.close().catch(() => {});
  }
}
