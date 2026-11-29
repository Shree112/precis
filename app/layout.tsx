import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Précis · the morning, distilled',
  description: 'Six stories a day, picked for your company and watchlist, each with sources you can check.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0f0f10' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..700;1,9..40,400&display=swap" rel="stylesheet" />
        <script dangerouslySetInnerHTML={{ __html: "try{var q=new URLSearchParams(location.search).get('theme');if(q){q==='dark'?localStorage.removeItem('precis:theme'):localStorage.setItem('precis:theme',q)}var t=localStorage.getItem('precis:theme');if(t)document.documentElement.dataset.theme=t}catch(e){}" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
