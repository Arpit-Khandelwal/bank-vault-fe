"use client";

import { useEffect, useState } from 'react';
import { useConnection, useWallet, useAnchorWallet } from '@solana/wallet-adapter-react';
import { Program, AnchorProvider, web3, BN, Idl } from '@coral-xyz/anchor';
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard } from './ui/GlassCard';
import { NeonButton } from './ui/NeonButton';
import { ArrowUpRight, ArrowDownLeft, Wallet, RefreshCw, Plus, X, ExternalLink } from 'lucide-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

// Import IDL (We'll need to define this or import it if available)
// For now, I'll inline a minimal IDL based on the lib.rs
import { AnchorBank } from '@/app/types/anchor_bank';
import IDL from "@/app/idl.json";

const PROGRAM_ID = new PublicKey(IDL.address);

export default function BankDashboard()
{
    const { connection } = useConnection();
    const wallet = useWallet();
    const anchorWallet = useAnchorWallet();

    const [vaultAddress, setVaultAddress] = useState<PublicKey | null>(null);
    const [vaultBalance, setVaultBalance] = useState<number>(0);
    const [walletBalance, setWalletBalance] = useState<number>(0);
    const [isAccountCreated, setIsAccountCreated] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const [amount, setAmount] = useState<string>("");
    const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw'>('deposit');
    const [lastSignature, setLastSignature] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const getExplorerUrl = (path: string, type: 'tx' | 'address') =>
    {
        return `https://orb.helius.dev/${type === 'tx' ? 'tx' : 'address'}/${path}?cluster=devnet`;
    };

    const getProgram = () =>
    {
        if (!anchorWallet) return null;
        const provider = new AnchorProvider(connection, anchorWallet, { preflightCommitment: 'processed' });
        return new Program<AnchorBank>(IDL as unknown as AnchorBank, provider);
    };

    const getBankPda = (publicKey: PublicKey) =>
    {
        return PublicKey.findProgramAddressSync(
            [publicKey.toBuffer(), Buffer.from("deposit")],
            PROGRAM_ID
        )[0];
    };

    const fetchBankData = async () =>
    {
        if (!wallet.publicKey || !anchorWallet) return;

        setLoading(true);
        try {
            // Fetch Wallet Balance
            const wBalance = await connection.getBalance(wallet.publicKey);
            setWalletBalance(wBalance / LAMPORTS_PER_SOL);

            const program = getProgram();
            if (!program) return;

            const pda = getBankPda(wallet.publicKey);
            setVaultAddress(pda);

            // Check if account exists by trying to fetch it
            try {
                // @ts-ignore
                await program.account.piggyBank.fetch(pda);
                setIsAccountCreated(true);

                // Get Vault Balance
                const vBalance = await connection.getBalance(pda);
                setVaultBalance(vBalance / LAMPORTS_PER_SOL);
            } catch (e) {
                console.log("Vault not created yet");
                setIsAccountCreated(false);
                setVaultBalance(0);
            }
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() =>
    {
        if (wallet.connected) {
            fetchBankData();
        } else {
            setVaultBalance(0);
            setWalletBalance(0);
            setIsAccountCreated(false);
        }
    }, [wallet.connected, wallet.publicKey]);

    const handleCreate = async () =>
    {
        if (!wallet.publicKey || !anchorWallet) return;
        setLoading(true);
        setLastSignature(null);
        try {
            const program = getProgram();
            if (!program) return;

            const pda = getBankPda(wallet.publicKey);

            const tx = await program.methods
                .create()
                .accounts({
                    piggyBank: pda,
                    signer: wallet.publicKey,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();

            setLastSignature(tx);
            await fetchBankData();
        } catch (error) {
            console.error("Error creating vault:", error);
            setError("Failed to create vault. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleTransaction = async () =>
    {
        if (!wallet.publicKey || !anchorWallet || !amount) return;
        setLoading(true);
        setLastSignature(null);
        try {
            const program = getProgram();
            if (!program) return;

            const pda = getBankPda(wallet.publicKey);
            const lamports = new BN(parseFloat(amount) * LAMPORTS_PER_SOL);

            let tx;
            if (activeTab === 'deposit') {
                tx = await program.methods
                    .deposit(lamports)
                    .accounts({
                        piggyBank: pda,
                        signer: wallet.publicKey,
                        systemProgram: SystemProgram.programId,
                    })
                    .rpc();
            } else {
                tx = await program.methods
                    .withdraw(lamports)
                    .accounts({
                        piggyBank: pda,
                        signer: wallet.publicKey,
                        systemProgram: SystemProgram.programId,
                    })
                    .rpc();
            }

            setLastSignature(tx);
            setAmount("");
            await fetchBankData();
        } catch (error) {
            console.error("Transaction failed:", error);
            setError("Transaction failed. Please check your balance and try again.");
        } finally {
            setLoading(false);
        }
    };

    const handlePercentage = (pct: number) =>
    {
        let balance = activeTab === 'deposit' ? walletBalance : vaultBalance;

        // Reserve 0.005 SOL for gas when depositing MAX
        if (activeTab === 'deposit' && pct === 1) {
            balance = Math.max(0, balance - 0.005);
        }

        const val = (balance * pct).toFixed(4);
        setAmount(val);
    };

    if (!wallet.connected) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-6">
                <GlassCard className="text-center py-12 px-6 md:px-8 max-w-sm w-full space-y-6 border-[#2A3040] shadow-2xl">
                    <div className="w-20 h-20 mx-auto bg-[#2A3040]/50 rounded-full flex items-center justify-center border border-[#C7F284]/20">
                        <Wallet size={40} className="text-[#C7F284]" />
                    </div>
                    <div className="space-y-3">
                        <h2 className="text-2xl font-bold text-white tracking-tight">
                            Connect Wallet
                        </h2>
                        <p className="text-[#94A3B8] text-sm leading-relaxed">
                            Connect your Solana wallet to access the Ion terminal and manage your assets.
                        </p>
                    </div>
                    <div className="pt-2">
                        <WalletMultiButton className="!bg-[#C7F284] !text-black !h-12 !w-full !justify-center !rounded-xl !font-bold hover:!bg-[#B2D976] transition-all" />
                    </div>
                </GlassCard>
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto w-full">
            {/* Header Removed - Managed Globally */}

            {!isAccountCreated ? (
                <GlassCard className="text-center py-16 px-8 space-y-8 border-[#2A3040] shadow-2xl relative overflow-hidden">
                    {/* Background decoration */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#C7F284] to-transparent opacity-50" />

                    <div className="w-24 h-24 mx-auto bg-[#13141B] rounded-full flex items-center justify-center border border-[#2A3040] shadow-inner">
                        <div className="w-16 h-16 bg-[#C7F284]/10 rounded-full flex items-center justify-center">
                            <Plus size={32} className="text-[#C7F284]" />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <h3 className="text-2xl font-bold text-white">Initialize Vault</h3>
                        <p className="text-[#94A3B8] text-sm max-w-xs mx-auto leading-relaxed">
                            Create your secure on-chain storage account to start depositing and earning.
                        </p>
                    </div>

                    <NeonButton onClick={handleCreate} isLoading={loading} className="w-full py-4 text-base font-bold tracking-wider">
                        Create Vault Account
                    </NeonButton>
                </GlassCard>
            ) : (
                <GlassCard className="space-y-6 border-[#2A3040]">
                    {/* Tabs */}
                    {/* Tabs - Segmented Control */}
                    <div className="bg-[#13141B] p-1.5 rounded-xl border border-[#2A3040] flex gap-1">
                        <button
                            onClick={() => { setActiveTab('deposit'); setAmount(''); }}
                            className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all duration-200 ${activeTab === 'deposit'
                                ? 'bg-[#2A3040] text-white shadow-lg shadow-black/20'
                                : 'text-[#64748B] hover:text-[#94A3B8] hover:bg-[#2A3040]/50'
                                }`}
                        >
                            Deposit
                        </button>
                        <button
                            onClick={() => { setActiveTab('withdraw'); setAmount(''); }}
                            className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all duration-200 ${activeTab === 'withdraw'
                                ? 'bg-[#2A3040] text-white shadow-lg shadow-black/20'
                                : 'text-[#64748B] hover:text-[#94A3B8] hover:bg-[#2A3040]/50'
                                }`}
                        >
                            Withdraw
                        </button>
                    </div>

                    {/* Input Area */}
                    <div className="space-y-4">
                        <div className="bg-[#13141B] border border-[#2A3040] rounded-2xl p-5 space-y-4 shadow-inner transition-colors focus-within:border-[#C7F284]/50">
                            <div className="flex justify-between text-xs font-medium text-[#64748B]">
                                <span>Amount</span>
                                <span>
                                    Available: <span className="text-[#C7F284] font-mono ml-1">
                                        {activeTab === 'deposit' ? walletBalance.toFixed(4) : vaultBalance.toFixed(4)} SOL
                                    </span>
                                </span>
                            </div>

                            <div className="flex items-center gap-4">
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="0.00"
                                    className="w-full bg-transparent text-4xl font-bold text-white placeholder-[#2A3040] focus:outline-none font-mono tracking-tight"
                                />
                                <div className="flex items-center gap-2 bg-[#2A3040] pl-3 pr-4 py-2 rounded-xl border border-[#2A3040]">
                                    <div className="w-6 h-6 rounded-full bg-black border border-[#C7F284] flex items-center justify-center">
                                        <div className="w-4 h-4 bg-[#C7F284] rounded-full opacity-20 animate-pulse" />
                                    </div>
                                    <span className="font-bold text-sm text-white">SOL</span>
                                </div>
                            </div>
                        </div>

                        {/* Percentage Buttons */}
                        <div className="grid grid-cols-4 gap-3">
                            {[0.25, 0.5, 0.75, 1].map((pct) => (
                                <button
                                    key={pct}
                                    onClick={() => handlePercentage(pct)}
                                    className="bg-[#2A3040] hover:bg-[#353C4F] text-[#94A3B8] hover:text-white py-3 rounded-xl text-xs font-bold transition-all border border-transparent hover:border-[#C7F284]/30 active:scale-95"
                                >
                                    {pct === 1 ? 'MAX' : `${pct * 100}%`}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Action Button */}
                    <NeonButton
                        onClick={handleTransaction}
                        isLoading={loading}
                        className="w-full py-4 text-base"
                        variant={activeTab === 'deposit' ? 'primary' : 'secondary'}
                    >
                        {activeTab === 'deposit' ? 'DEPOSIT SOL' : 'WITHDRAW SOL'}
                    </NeonButton>

                    {/* Stats Rows */}
                    <div className="space-y-3 pt-4 border-t border-[#2A3040]">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-[#64748B]">Wallet Balance</span>
                            <div className="flex items-center gap-2">
                                <span className="text-white font-mono">{walletBalance.toFixed(4)} SOL</span>
                                <a
                                    href={getExplorerUrl(wallet.publicKey?.toString() || '', 'address')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#C7F284] hover:underline text-xs"
                                >
                                    View
                                </a>
                            </div>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-[#64748B]">Vault Balance</span>
                            <div className="flex items-center gap-2">
                                <span className="text-white font-mono">{vaultBalance.toFixed(4)} SOL</span>
                                <a
                                    href={getExplorerUrl(wallet.publicKey ? getBankPda(wallet.publicKey).toString() : '', 'address')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#C7F284] hover:underline text-xs"
                                >
                                    View
                                </a>
                            </div>
                        </div>
                    </div>
                </GlassCard>
            )}

            {/* Transaction Success Toast */}
            <AnimatePresence>
                {lastSignature && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="fixed bottom-4 left-4 right-4 md:left-auto md:bottom-8 md:right-8 z-50"
                    >
                        <div className="bg-[#1C212E] border border-[#C7F284]/20 text-white p-4 rounded-xl shadow-2xl flex items-start gap-4 md:min-w-[320px]">
                            <div className="bg-[#C7F284]/10 p-2 rounded-full text-[#C7F284] mt-0.5">
                                <RefreshCw size={18} className="animate-spin-slow" />
                            </div>
                            <div className="flex-1 space-y-1">
                                <h4 className="font-bold text-[#C7F284] text-sm">Transaction Successful!</h4>
                                <a
                                    href={getExplorerUrl(lastSignature, 'tx')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-[#94A3B8] hover:text-white flex items-center gap-1 transition-colors group"
                                >
                                    View on Helius Explorer
                                    <ExternalLink size={10} className="opacity-50 group-hover:opacity-100" />
                                </a>
                            </div>
                            <button
                                onClick={() => setLastSignature(null)}
                                className="text-[#64748B] hover:text-white transition-colors p-1"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Error Toast */}
            <AnimatePresence>
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="fixed bottom-4 left-4 right-4 md:left-auto md:bottom-8 md:right-8 z-50"
                    >
                        <div className="bg-[#1C212E] border border-red-500/20 text-white p-4 rounded-xl shadow-2xl flex items-start gap-4 md:min-w-[320px]">
                            <div className="bg-red-500/10 p-2 rounded-full text-red-500 mt-0.5">
                                <X size={18} />
                            </div>
                            <div className="flex-1 space-y-1">
                                <h4 className="font-bold text-red-500 text-sm">Error</h4>
                                <p className="text-xs text-[#94A3B8]">{error}</p>
                            </div>
                            <button
                                onClick={() => setError(null)}
                                className="text-[#64748B] hover:text-white transition-colors p-1"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
