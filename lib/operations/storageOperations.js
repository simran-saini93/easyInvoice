/**
 * Storage Operations
 * Handles file uploads to Supabase Storage (logos, PDFs)
 */

import { supabase } from "@/lib/supabaseClient";

// ============================================
// LOGO UPLOADS
// ============================================

/**
 * Upload business logo to Supabase Storage
 * @param {File} file - Logo file
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, url?: string, error?: string}>}
 */
export async function uploadLogo(file, businessId) {
  try {
    // Validate file
    if (!file) throw new Error("No file provided");
    
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      throw new Error("File too large. Maximum size is 2MB");
    }

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      throw new Error("Invalid file type. Only JPG, PNG, and WebP are allowed");
    }

    // Generate unique filename
    const fileExt = file.name.split(".").pop();
    const fileName = `${businessId}-${Date.now()}.${fileExt}`;
    const filePath = `logos/${fileName}`;

    // Upload file
    const { data, error } = await supabase.storage
      .from("logos")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw error;

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from("logos")
      .getPublicUrl(filePath);

    return {
      success: true,
      url: publicUrl,
      path: filePath,
    };
  } catch (error) {
    console.error("Upload logo error:", error);
    return {
      success: false,
      error: error.message || "Failed to upload logo",
    };
  }
}

/**
 * Delete logo from storage
 * @param {string} filePath - File path in storage
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function deleteLogo(filePath) {
  try {
    const { error } = await supabase.storage
      .from("logos")
      .remove([filePath]);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Delete logo error:", error);
    return {
      success: false,
      error: error.message || "Failed to delete logo",
    };
  }
}

// ============================================
// PDF UPLOADS
// ============================================

/**
 * Upload invoice PDF to Supabase Storage
 * @param {Blob} pdfBlob - PDF blob
 * @param {string} invoiceNumber - Invoice number for filename
 * @param {string} businessId - Business ID
 * @returns {Promise<{success: boolean, url?: string, error?: string}>}
 */
export async function uploadInvoicePDF(pdfBlob, invoiceNumber, businessId) {
  try {
    if (!pdfBlob) throw new Error("No PDF provided");

    // Generate filename
    const sanitizedInvoiceNumber = invoiceNumber.replace(/[^a-zA-Z0-9-]/g, "_");
    const fileName = `${businessId}/${sanitizedInvoiceNumber}-${Date.now()}.pdf`;
    const filePath = `invoices/${fileName}`;

    // Upload file
    const { data, error } = await supabase.storage
      .from("invoices")
      .upload(filePath, pdfBlob, {
        contentType: "application/pdf",
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw error;

    // Get signed URL (private bucket)
    const { data: { signedUrl }, error: urlError } = await supabase.storage
      .from("invoices")
      .createSignedUrl(filePath, 60 * 60 * 24 * 7); // 7 days

    if (urlError) throw urlError;

    return {
      success: true,
      url: signedUrl,
      path: filePath,
    };
  } catch (error) {
    console.error("Upload PDF error:", error);
    return {
      success: false,
      error: error.message || "Failed to upload PDF",
    };
  }
}

/**
 * Get signed URL for invoice PDF (refresh expired URL)
 * @param {string} filePath - File path in storage
 * @param {number} expiresIn - Expiry time in seconds (default: 7 days)
 * @returns {Promise<{success: boolean, url?: string, error?: string}>}
 */
export async function getInvoicePDFUrl(filePath, expiresIn = 60 * 60 * 24 * 7) {
  try {
    const { data, error } = await supabase.storage
      .from("invoices")
      .createSignedUrl(filePath, expiresIn);

    if (error) throw error;

    return {
      success: true,
      url: data.signedUrl,
    };
  } catch (error) {
    console.error("Get PDF URL error:", error);
    return {
      success: false,
      error: error.message || "Failed to get PDF URL",
    };
  }
}

/**
 * Delete invoice PDF from storage
 * @param {string} filePath - File path in storage
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function deleteInvoicePDF(filePath) {
  try {
    const { error } = await supabase.storage
      .from("invoices")
      .remove([filePath]);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error("Delete PDF error:", error);
    return {
      success: false,
      error: error.message || "Failed to delete PDF",
    };
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Convert File/Blob to base64
 * @param {File|Blob} file - File or Blob object
 * @returns {Promise<string>} Base64 string
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}

/**
 * Compress image before upload
 * @param {File} file - Image file
 * @param {number} maxWidth - Max width in pixels
 * @param {number} quality - Quality 0-1
 * @returns {Promise<Blob>} Compressed image blob
 */
export function compressImage(file, maxWidth = 800, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        // Calculate new dimensions
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("Canvas to Blob conversion failed"));
            }
          },
          file.type,
          quality
        );
      };

      img.onerror = () => reject(new Error("Image load failed"));
      img.src = e.target.result;
    };

    reader.onerror = () => reject(new Error("FileReader failed"));
    reader.readAsDataURL(file);
  });
}

/**
 * Get file size in human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted size
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";
  
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
}