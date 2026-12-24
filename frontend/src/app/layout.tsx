import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "RiceLeaf — Rice Leaf Disease Diagnosis",
  description:
    "Upload a rice leaf field image to identify Healthy Leaf, Bacterial Leaf Blight, Brown Spot, or Tungro Virus using EfficientNetV2 trained on RiceLeafBD.",
  openGraph: {
    title: "RiceLeaf — Rice Leaf Disease Diagnosis",
    description:
      "AI-powered rice leaf disease detection using EfficientNetV2B0 transfer learning (RiceLeafBD).",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "RiceLeaf — Rice Leaf Disease Diagnosis",
    description:
      "Upload a rice leaf photo to detect Healthy Leaf, Bacterial Leaf Blight, Brown Spot, or Tungro Virus.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink font-sans">
        {children}
      </body>
    </html>
  );
}
