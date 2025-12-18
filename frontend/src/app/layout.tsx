import type { Metadata } from 'next';
import { Crimson_Text, IM_Fell_English } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';

const crimson = Crimson_Text({ 
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-crimson',
});

const fell = IM_Fell_English({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-fell',
});

export const metadata: Metadata = {
  title: 'ChainPledge - Promises on the Blockchain',
  description: 'Make public promises with ETH stakes. Keep them or lose your stake.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${crimson.variable} ${fell.variable} font-serif bg-[#FDF6E3] text-[#5C4033]`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}