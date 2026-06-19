import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import "../styles/globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { Toaster } from "react-hot-toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: {
    default: "BookBuddy AI – Your AI-Powered Reading Companion",
    template: "%s | BookBuddy AI",
  },
  description:
    "Transform any book or PDF into an interactive learning experience. Get AI explanations, quizzes, flashcards, and personalized notes with BookBuddy AI.",
  keywords: [
    "AI tutor",
    "book reader",
    "PDF reader",
    "study assistant",
    "AI flashcards",
    "quiz generator",
    "reading companion",
    "BookBuddy AI",
  ],
  authors: [{ name: "BookBuddy AI Team" }],
  creator: "BookBuddy AI",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://bookbuddy.ai",
    siteName: "BookBuddy AI",
    title: "BookBuddy AI – Your AI-Powered Reading Companion",
    description:
      "Transform any book or PDF into an interactive learning experience with AI-powered explanations, quizzes, and flashcards.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "BookBuddy AI",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BookBuddy AI – Your AI-Powered Reading Companion",
    description:
      "Transform any book or PDF into an interactive learning experience.",
    images: ["/og-image.png"],
    creator: "@bookbuddyai",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png" }],
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0f" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${outfit.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${inter.className} antialiased`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          <QueryProvider>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: "rgba(15, 15, 26, 0.95)",
                  color: "#f8fafc",
                  border: "1px solid rgba(99, 102, 241, 0.2)",
                  backdropFilter: "blur(20px)",
                  borderRadius: "12px",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  fontSize: "14px",
                  fontFamily: "Inter, sans-serif",
                },
                success: {
                  iconTheme: {
                    primary: "#6366f1",
                    secondary: "#fff",
                  },
                },
                error: {
                  iconTheme: {
                    primary: "#ef4444",
                    secondary: "#fff",
                  },
                },
              }}
            />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
