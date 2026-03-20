import type { Metadata } from "next";
import { AuthProvider } from "@/app/context/AuthContext";
import "./globals.css"; 

export const metadata: Metadata = {
  title: "ChitFund Pro",
  description: "Savings Group Management",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }} suppressHydrationWarning>
        <AuthProvider> {children} </AuthProvider>
      </body>
    </html>
  );
}