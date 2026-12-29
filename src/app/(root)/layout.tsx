import type { Metadata } from "next";
import { BASE_PATH } from "@/lib/assets";

export const metadata: Metadata = {
  title: "Nitaq",
  robots: { index: false, follow: true },
};

export default function RootRedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta httpEquiv="refresh" content={`0;url=${BASE_PATH}/en/`} />
      </head>
      <body style={{ margin: 0, background: "#0e0e14" }}>{children}</body>
    </html>
  );
}
