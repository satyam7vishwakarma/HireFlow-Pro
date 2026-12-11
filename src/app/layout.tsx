import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "HireFlow Pro | Smart Recruitment Platform",
    template: "%s | HireFlow Pro",
  },
  description:
    "A modern recruitment and applicant tracking platform for candidates and hiring teams.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#151827",
              color: "#f8fafc",
              border: "1px solid #303047",
              borderRadius: "12px",
            },
            success: {
              iconTheme: {
                primary: "#22c55e",
                secondary: "#ffffff",
              },
            },
          }}
        />
      </body>
    </html>
  );
}