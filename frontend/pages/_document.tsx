import { Head, Html, Main, NextScript } from 'next/document';
export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta name="description" content="ArchTech turns building drawings into a 3D hologram you control with your hands." />
        <meta name="theme-color" content="#0B194A" />
      </Head>
      <body><Main /><NextScript /></body>
    </Html>
  );
}
