import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "AskMyDB — natural language to SQL",
  description: "Query a database in plain English with a local LLM.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
