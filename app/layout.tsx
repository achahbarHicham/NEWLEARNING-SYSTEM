import type {Metadata} from 'next';
import {Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono} from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'SprintFlow — Project Milestone & Weekly Capacity Tracker',
  description:
    'Agile project management and weekly capacity workspace with 40-hour personal capacity tracking, task time estimation, milestone progress bars, and Hostinger MySQL database integration.',
  openGraph: {
    title: 'SprintFlow — Project Milestone & Weekly Capacity Tracker',
    description:
      'Agile project management and weekly capacity workspace with 40-hour personal capacity tracking, task time estimation, milestone progress bars, and Hostinger MySQL database integration.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SprintFlow — Project Milestone & Weekly Capacity Tracker',
    description:
      'Agile project management and weekly capacity workspace with 40-hour personal capacity tracking, task time estimation, milestone progress bars, and Hostinger MySQL database integration.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-slate-50 text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900"
      >
        {children}
      </body>
    </html>
  );
}
