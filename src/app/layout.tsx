import type { Metadata } from 'next'
import './globals.css'
import TutorChat from '@/components/TutorChat'

export const metadata: Metadata = {
  title: 'CENT Forex — Portal de Inversiones',
  description: 'Plataforma educativa de inversiones: Forex, Cripto, Acciones y más. Para miembros CiENTe+ y público general.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        {children}
        <TutorChat />
      </body>
    </html>
  )
}
