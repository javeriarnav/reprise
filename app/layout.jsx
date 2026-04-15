import './globals.css'

export const metadata = {
  title: 'Reprise',
  description: 'Google Review Manager for Medical Clinics',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-bg-base text-text-primary">
        {children}
      </body>
    </html>
  )
}
