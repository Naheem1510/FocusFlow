import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor wraps the static Next.js export (./out) in a native shell. Because
 * it runs the real web app inside a secure-context WebView (https://localhost),
 * WebCrypto, the rich-text notes editor, the Vault, and account sync all work
 * exactly as they do on the web — no native re-implementation needed. The
 * backend is unchanged: the app calls the Cloudflare Worker over HTTPS (CORS is
 * already open on the worker).
 */
const config: CapacitorConfig = {
  appId: "com.focusflow.app",
  appName: "FocusFlow",
  webDir: "out",
  backgroundColor: "#0E0D22",
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: "#0E0D22",
      showSpinner: false,
    },
  },
};

export default config;
