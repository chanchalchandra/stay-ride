import './globals.css'

export const metadata = {
  title: 'STAY&RIDE — Stays & Vehicle Rentals',
  description: 'Affordable short-term stays and vehicle rentals with real-time availability.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
