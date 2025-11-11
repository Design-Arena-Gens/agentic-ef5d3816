import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Video Generator ? Veo 3.1 8K Cinematic',
  description: 'Generate ultra-realistic 8K cinematic videos powered by Google Veo 3.1.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
