import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { headers } from 'next/headers';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { SITE_URL, rssTypes } from '@/lib/seo';
import { Providers } from '@/providers';
import '@/styles/globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '교사쉼터',
    template: '%s | 교사쉼터',
  },
  description: '특수교사, 보육교사, 어린이집 교사, 유치원교사를 위한 커뮤니티. 고민을 나누고 정보를 공유하는 교사쉼터.',
  keywords: ['교사', '교사쉼터', '특수교사', '보육교사', '어린이집 교사', '유치원교사', '어린이집', '교사 커뮤니티', '교육', '아동', '아동발달', '아동교육', '특수아동'],
  authors: [{ name: '교사쉼터' }],
  creator: '교사쉼터',
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
    other: {
      'naver-site-verification': [
        'a4be6b7d0289d9058229b6367486ca8a6873dcbf',
        'ce3cba45e6550fd5c1fc27a4e8e52bf497665643',
      ],
    },
  },
  alternates: { types: rssTypes },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: '/', // metadataBase 기준 상대경로
    title: '교사쉼터',
    description: '특수교사, 보육교사, 어린이집 교사, 유치원교사를 위한 커뮤니티. 고민을 나누고 정보를 공유하세요.',
    siteName: '교사쉼터',
    images: [{ url: '/og-default.png', width: 1200, height: 630, alt: '교사쉼터' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '교사쉼터',
    description: '특수교사, 보육교사, 어린이집 교사, 유치원교사를 위한 커뮤니티. 고민을 나누고 정보를 공유하세요.',
    images: ['/og-default.png'],
  },
  // 로그인·개인 영역을 기본 제외하고 공개 페이지에서만 색인을 허용한다.
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // CSP nonce: middleware에서 x-nonce 헤더를 설정하고, headers()를 호출하여 동적 렌더링 강제
  // Next.js는 응답의 CSP 헤더에서 nonce를 자동 추출하여 내부 인라인 스크립트(<script>)에 적용
  // 향후 외부 스크립트 추가 시: <Script nonce={nonce} src="..." />
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const nonce = (await headers()).get('x-nonce') || '';

  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      {/* 향후 외부 스크립트 추가 시 nonce prop을 전달: <Script nonce={nonce} ... /> */}
      <body className={inter.className}>
        <NextIntlClientProvider messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
