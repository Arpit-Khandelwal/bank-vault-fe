import Image from "next/image";
import { AppWalletProvider } from "./components/WalletProvider";
import BankDashboard from "./components/BankDashboard";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { ToastProvider } from "./context/ToastContext";

export default function Home()
{
  return (
    <AppWalletProvider>
      <ToastProvider>
        <main className="min-h-screen flex flex-col bg-[#13141B]">
          <Header />

          <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 relative z-0">
            {/* Subtle Grid Background */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none mix-blend-overlay"></div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#13141B] via-transparent to-[#13141B] pointer-events-none"></div>

            <BankDashboard />
          </div>

          <Footer />
        </main>
      </ToastProvider>
    </AppWalletProvider>
  );
}
