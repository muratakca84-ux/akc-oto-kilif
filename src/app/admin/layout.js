import "../admin.css";
import "../admin-overview.css";
import "../admin-app.css";
import "../admin-analytics.css";
import { SPLASH_IMAGES } from "./_admin/app-screens";

export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
  manifest: "/panel.webmanifest",
  icons: { icon: "/images/panel/simge-192.png", apple: "/images/panel/simge-apple-180.png" },
  appleWebApp: { capable: true, title: "AKC Panel", statusBarStyle: "default", startupImage: SPLASH_IMAGES },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function AdminLayout({ children }) {
  return children;
}
