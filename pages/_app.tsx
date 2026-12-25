import "../components/plasmic/blank_project/plasmic.css"; // plasmic-import: d1ZYgxyNNzsujdoovDYjrL/projectcss
import "@/styles/globals.css";
import { PlasmicRootProvider } from "@plasmicapp/react-web";
import type { AppProps } from "next/app";
import Head from "next/head";
import Link from "next/link";

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <PlasmicRootProvider Head={Head} Link={Link}>
      <Head>
        <meta name="viewport" content="width=1440" />
      </Head>
      <Component {...pageProps} />
    </PlasmicRootProvider>
  );
}
