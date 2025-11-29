"use client";

import dynamic from 'next/dynamic';
import { Zap } from 'lucide-react';

const WalletMultiButton = dynamic(
    () => import('@solana/wallet-adapter-react-ui').then((mod) => mod.WalletMultiButton),
    { ssr: false }
);

export const Header = () =>
{
    return (
        <header className="w-full py-6 px-4 md:px-8 flex justify-between items-center border-b border-[#2A3040] bg-[#13141B]/80 backdrop-blur-md sticky top-0 z-50">
            <div className="flex items-center gap-3">
                <div className="bg-[#C7F284] p-2 rounded-lg">
                    <Zap size={24} className="text-[#13141B] fill-current" />
                </div>
                <div className="flex flex-col">
                    <h1 className="text-xl font-bold text-white tracking-tight leading-none">ION</h1>
                    <span className="text-[10px] text-[#94A3B8] font-mono tracking-wider">
                        ONCHAIN VAULT

                    </span>
                </div>
                <div className="ml-4 px-2 py-1 bg-[#C7F284]/10 border border-[#C7F284]/20 rounded text-[10px] font-bold text-[#C7F284] tracking-wider uppercase">
                    Devnet Only
                </div>
            </div>

            <div>
                <WalletMultiButton className="!bg-[#2A3040] !h-10 !px-6 !rounded-lg !text-sm !font-bold hover:!bg-[#353C4F] transition-all border border-[#C7F284]/10" />
            </div>
        </header>
    );
};
