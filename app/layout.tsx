import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Easy QR Code Generator - Smooth, Logo & Gradient QR Codes',
  description:
    'Create beautiful QR codes for links, music, video, images, WiFi and more - with smooth shapes, logos, gradients and HD PNG/SVG downloads.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}

