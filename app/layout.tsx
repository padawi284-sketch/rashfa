import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/components/store-provider';
import { Header } from '@/components/header';
export const metadata: Metadata = { title: 'رشفة | كل اللي نفسك فيه، لحد عندك', description: 'متجر رشفة للمشروبات في القاهرة' };
export default function RootLayout({ children }: Readonly<{children:React.ReactNode}>) { return <html lang="ar" dir="rtl"><body><StoreProvider><Header/><main>{children}</main><footer className="footer"><div className="container footer-inner"><div><b className="brand">رشفة<span>.</span></b><p>انتعاشك في كل رشفة. توصيل سريع في القاهرة.</p></div><div>© {new Date().getFullYear()} رشفة — جميع الحقوق محفوظة</div></div></footer></StoreProvider></body></html>; }
