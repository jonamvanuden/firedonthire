import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { auth, signOut } from "@/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ContactFab from "@/components/ContactFab";
import ConsentBanner from "@/components/ConsentBanner";
import Tracker from "@/components/Tracker";
import "./globals.css";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "FireDontHire — AI, Automation & the Future of Work",
    template: "%s · FireDontHire",
  },
  description:
    "A practical blog for companies that want to use AI and automation to get more done with fewer people.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport = { themeColor: "#ff5a1f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const user = session?.user;

  const userSlot = user?.id ? (
    <form
      className="user-badge"
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    >
      {user.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="avatar" src={user.image} alt={user.name ?? ""} referrerPolicy="no-referrer" />
      ) : (
        <span className="avatar avatar-fallback">{(user.name ?? "?").slice(0, 1)}</span>
      )}
      <button className="link-btn" title="Sign out">
        Sign out
      </button>
    </form>
  ) : null;

  return (
    <html lang="en">
      <body className={font.variable}>
        <Header userSlot={userSlot} />
        <main>{children}</main>
        <Footer />
        <ContactFab />
        <ConsentBanner />
        <Tracker />
      </body>
    </html>
  );
}
