"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import Link from "next/link";

export default function ConfirmPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [status, setStatus] = useState("loading"); // loading | success | error
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const confirmEmail = async () => {
      const token_hash = searchParams.get("token_hash");
      const type = searchParams.get("type");

      if (!token_hash || !type) {
        setErrorMessage("Invalid confirmation link. Please sign up again.");
        setStatus("error");
        return;
      }

      try {
        const { error } = await supabase.auth.verifyOtp({
          token_hash,
          type,
        });

        if (error) throw error;

        setStatus("success");

        // Redirect to onboarding after 2 seconds
        setTimeout(() => {
          router.push("/onboarding");
        }, 2000);
      } catch (err) {
        console.error("Email confirmation error:", err);
        setErrorMessage(
          err.message === "Token has expired or is invalid"
            ? "This confirmation link has expired. Please sign up again."
            : err.message || "Confirmation failed. Please try again."
        );
        setStatus("error");
      }
    };

    confirmEmail();
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <rect x="5" y="2" width="14" height="20" rx="2" />
              <line x1="9" y1="7" x2="15" y2="7" />
              <line x1="9" y1="11" x2="15" y2="11" />
              <line x1="9" y1="15" x2="12" y2="15" />
            </svg>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium tracking-wide uppercase">
            EasyInvoice
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-10 text-center">

          {/* Loading */}
          {status === "loading" && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                <Loader2 size={32} className="text-blue-600 dark:text-blue-400 animate-spin" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                  Confirming your email
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  Please wait a moment...
                </p>
              </div>
            </div>
          )}

          {/* Success */}
          {status === "success" && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-green-50 dark:bg-green-900/20 flex items-center justify-center">
                <CheckCircle size={32} className="text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                  Email Confirmed!
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  Your account is verified. Setting up your workspace...
                </p>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden mt-2">
                <div className="bg-blue-600 h-1.5 rounded-full animate-[grow_2s_ease-in-out_forwards]" />
              </div>
            </div>
          )}

          {/* Error */}
          {status === "error" && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                <XCircle size={32} className="text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                  Confirmation Failed
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  {errorMessage}
                </p>
              </div>
              <div className="flex flex-col gap-2 w-full mt-2">
                <Link
                  href="/signup"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-colors text-sm"
                >
                  Sign Up Again
                </Link>
                <Link
                  href="/login"
                  className="w-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-medium py-3 rounded-lg transition-colors text-sm"
                >
                  Back to Login
                </Link>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}