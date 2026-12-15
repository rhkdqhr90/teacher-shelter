import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata('/support', '문의하기', '교사쉼터 고객센터 문의하기');

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
