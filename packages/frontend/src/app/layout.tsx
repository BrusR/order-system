import React from 'react';

export const metadata = {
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
      <body>{children}</body>
    </html>
  );
}
