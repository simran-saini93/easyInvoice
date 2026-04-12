/**
 * Invoice Number Generator
 * Handles auto-incrementing invoice numbers with custom prefix per business
 */

/**
 * Generate next invoice number based on business settings
 * @param {string} prefix - Business invoice prefix (e.g., "INV", "LEO")
 * @param {number} lastNumber - Last invoice number used
 * @returns {string} Next invoice number (e.g., "INV-001", "LEO-023")
 */
export function generateInvoiceNumber(prefix, lastNumber) {
  const nextNumber = (lastNumber || 0) + 1;
  const paddedNumber = String(nextNumber).padStart(3, '0');
  return `${prefix}-${paddedNumber}`;
}

/**
 * Parse invoice number to extract prefix and number
 * @param {string} invoiceNumber - Full invoice number (e.g., "INV-001")
 * @returns {object} { prefix: string, number: number }
 */
export function parseInvoiceNumber(invoiceNumber) {
  if (!invoiceNumber) return { prefix: "INV", number: 0 };

  const match = invoiceNumber.match(/^(.+?)-(\d+)$/);
  
  if (match) {
    return {
      prefix: match[1],
      number: parseInt(match[2], 10)
    };
  }

  // Fallback if format doesn't match
  return { prefix: "INV", number: 0 };
}

/**
 * Validate invoice number format
 * @param {string} invoiceNumber - Invoice number to validate
 * @returns {boolean} True if valid format
 */
export function isValidInvoiceNumber(invoiceNumber) {
  if (!invoiceNumber) return false;
  
  // Must be in format: PREFIX-###
  const pattern = /^[A-Z0-9]+-\d{3,}$/;
  return pattern.test(invoiceNumber);
}

/**
 * Format number with padding
 * @param {number} number - Number to format
 * @param {number} padding - Number of digits (default: 3)
 * @returns {string} Padded number string
 */
export function padInvoiceNumber(number, padding = 3) {
  return String(number).padStart(padding, '0');
}
