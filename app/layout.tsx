import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OAuthPath: how hard is it to get an OAuth app approved?",
  description:
    "Shareable, evidence-labelled guides for creating and getting approval for provider OAuth apps, plus an agent that researches any app live.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/85 backdrop-blur print:hidden">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-zinc-900 text-xs text-white">⇄</span>
              OAuthPath
            </Link>
            <nav className="flex items-center gap-5 text-sm text-zinc-600">
              <Link href="/#library" className="hover:text-zinc-900">
                Library
              </Link>
              <Link href="/generate" className="hover:text-zinc-900">
                Generate a guide
              </Link>
              <Link href="/method" className="hover:text-zinc-900">
                Method
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 print:hidden">
          Guides are research aids, not provider statements. Every claim is labelled with how we know it. Check the sources before you commit to a launch date.
        </footer>
      </body>
    </html>
  );
}
