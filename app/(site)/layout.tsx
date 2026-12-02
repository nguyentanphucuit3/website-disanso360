import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { RobotWidget } from "@/components/ai/RobotWidget";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-7xl px-3 pt-6 sm:px-5">{children}</main>
      <Footer />
      <RobotWidget />
    </>
  );
}
