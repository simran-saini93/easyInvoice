import { NextResponse } from "next/server";

const isDev = process.env.NODE_ENV === "development";

async function getBrowser() {
  if (isDev) {
    // Local — puppeteer-core with system Chrome
    const puppeteer = (await import("puppeteer-core")).default;
    return puppeteer.launch({
      headless: true,
      executablePath:
        process.platform === "darwin"
          ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
          : process.platform === "win32"
          ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
          : "/usr/bin/google-chrome",
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    });
  }

  // Vercel / production — sparticuz chromium
  const chromium  = (await import("@sparticuz/chromium-min")).default;
  const puppeteer = (await import("puppeteer-core")).default;

  const executablePath = await chromium.executablePath(
    `https://github.com/Sparticuz/chromium/releases/download/v131.0.1/chromium-v131.0.1-pack.tar`
  );

  return puppeteer.launch({
    args:            chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath,
    headless:        chromium.headless,
  });
}

export async function POST(request) {
  let browser = null;

  try {
    const body = await request.json().catch(() => null);
    if (!body?.html) {
      return NextResponse.json({ error: "Missing html in request body" }, { status: 400 });
    }

    const { html, invoiceNumber } = body;

    browser = await getBrowser();
    const page = await browser.newPage();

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
    return NextResponse.json({ error: err.message || "PDF generation failed" }, { status: 500 });

  } finally {
    if (browser) browser.close().catch(() => {});
  }
}
