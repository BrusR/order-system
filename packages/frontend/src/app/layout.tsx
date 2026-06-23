import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Order Management System',
  description: 'Sistema de gestión de pedidos para delivery',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <main className="container mx-auto px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
