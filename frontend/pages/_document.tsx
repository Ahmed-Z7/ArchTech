import { LANG_SCRIPT } from '@/lib/lang';
import { Head, Html, Main, NextScript } from 'next/document';
export default function Document() {
  return (
    <Html lang="ar-EG" dir="rtl">
      <Head>
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta name="description" content="ArchTech بيحوّل رسومات المباني لهولوجرام 3D بتتحكم فيه بإيدك." />
        <meta name="theme-color" content="#0B194A" />
      </Head>
      <body><Main /><NextScript /></body>
    </Html>
  );
}
