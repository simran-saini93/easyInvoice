import './globals.css';
import AuthInitializer from '@/components/AuthInitializer';

export const metadata = {
  title:       'EasyInvoice - Professional B2B Invoicing',
  description: 'Create, send and manage professional invoices with ease.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Prevent dark mode flash on page load */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <AuthInitializer />
        {children}
      </body>
    </html>
  );
}