import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'WRNXT Client Portal',
  description: 'Project transparency. All in one place.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
