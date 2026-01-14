"use client";

import { useEffect, useState } from 'react';
import { useConnection, useWallet, useAnchorWallet } from '@solana/wallet-adapter-react';
import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { GlassCard } from './ui/GlassCard';
import { NeonButton } from './ui/NeonButton';
import { Wallet, RefreshCw, Plus, AlertTriangle } from 'lucide-react';
import dynamic from 'next/dynamic';

const WalletMultiButton = dynamic(
    () => import('@solana/wallet-adapter-react-ui').then((mod) => mod.WalletMultiButton),
    { ssr: false }
);

// Import IDL (We'll need to define this or import it if available)
// For now, I'll inline a minimal IDL based on the lib.rs
import { AnchorBank } from '@/app/types/anchor_bank';
import IDL from "@/app/idl.json";
import { useToast } from '@/app/context/ToastContext';

const PROGRAM_ID = new PublicKey(IDL.address);

export default function BankDashboard()
{
    const { connection } = useConnection();
    const wallet = useWallet();
    const anchorWallet = useAnchorWallet();

    const [lockTime, setLockTime] = useState(10); // Default 10 seconds

    const [vaultAddress, setVaultAddress] = useState<PublicKey | null>(null);
    const [vaultBalance, setVaultBalance] = useState<number>(0);
    const [walletBalance, setWalletBalance] = useState<number>(0);
    const [isAccountCreated, setIsAccountCreated] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const [amount, setAmount] = useState<string>("");
    const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw'>('deposit');

    const [isCorrupted, setIsCorrupted] = useState<boolean>(false);
    const [showWarning, setShowWarning] = useState<boolean>(false);

    const { addToast } = useToast();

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

    const formatBalance = (balance: number) => {
        return (Math.floor(balance * 10000) / 10000).toFixed(4);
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
                await program.account.piggyBank.fetch(pda);
                setIsAccountCreated(true);
                setIsCorrupted(false);

                // Get Vault Balance
                const vBalance = await connection.getBalance(pda);
                setVaultBalance(vBalance / LAMPORTS_PER_SOL);
            } catch (e: unknown) {
                console.log("Vault fetch error:", e);
                // Check for deserialization error (3003)
                const errorString = String(e);
                if (errorString.includes("3003") || errorString.includes("AccountDidNotDeserialize")) {
                    setIsCorrupted(true);
                    // We still want to see the balance of the corrupted account if possible, 
                    // but usually we can just get it from lamports
                    try {
                        const info = await connection.getAccountInfo(pda);
                        if (info) {
                            setVaultBalance(info.lamports / LAMPORTS_PER_SOL);
                        }
                    } catch (err) { console.log("Could not fetch balance of corrupted account", err); }
                } else {
                    console.log("Vault not created yet");
                }
                setIsAccountCreated(false);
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
            setIsCorrupted(false);
        } else {
            setVaultBalance(0);
            setWalletBalance(0);
            setIsAccountCreated(false);
        }
    }, [wallet.connected, wallet.publicKey]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleReset = async () =>
    {
        if (!wallet.publicKey || !anchorWallet) return;
        setLoading(true);

        try {
            const program = getProgram();
            if (!program) return;

            const pda = getBankPda(wallet.publicKey);

            const tx = await program.methods
                .reset()
                .accounts({})
                .rpc();

            addToast({
                type: 'success',
                message: 'Account reset successfully! Funds recovered.',
                txSignature: tx
            });

            // After reset, the account is closed, so we are ready to create a new one
            setIsCorrupted(false);
            await fetchBankData();
        } catch (error) {
            console.error("Error resetting vault:", error);
            addToast({
                type: 'error',
                message: "Failed to reset vault."
            });
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () =>
    {
        if (!wallet.publicKey || !anchorWallet) return;
        setLoading(true);

        try {
            const program = getProgram();
            if (!program) return;

            const pda = getBankPda(wallet.publicKey);

            const tx = await program.methods
                .create()
                .accounts({})
                .rpc();

            addToast({
                type: 'success',
                message: 'Vault created successfully!',
                txSignature: tx
            });
            await fetchBankData();
        } catch (error) {
            console.error("Error creating vault:", error);

            addToast({
                type: 'error',
                message: "Failed to create vault. Please try again."
            });
        } finally {
            setLoading(false);
        }
    };

    const executeTransaction = async () =>
    {
        if (!wallet.publicKey || !anchorWallet || !amount) return;
        setLoading(true);

        try {
            const program = getProgram();
            if (!program) return;

            const lamports = new BN(parseFloat(amount) * LAMPORTS_PER_SOL);

            let tx;
            if (activeTab === 'deposit') {
                tx = await program.methods
                    .deposit(lamports)
                    .accounts({})
                    .rpc();
            } else {
                tx = await program.methods
                    .withdraw(lamports)
                    .accounts({})
                    .rpc();
            }

            const action = activeTab === 'deposit' ? 'Deposit' : 'Withdraw';
            addToast({
                type: 'success',
                message: `${action} Successful!`,
                txSignature: tx
            });
            setAmount("");
            setShowWarning(false);
            await fetchBankData();
        } catch (error) {
            console.error("Transaction failed:", error);
            addToast({
                type: 'error',
                message: "Transaction failed. Please check your balance and try again."
            });
        } finally {
            setLoading(false);
        }
    };

    const handleTransaction = async () =>
    {
        if (!wallet.publicKey || !anchorWallet || !amount) return;
        
        if (activeTab === 'withdraw') {
             const val = parseFloat(amount);
             const rentBuffer = 0.002; // ~0.00118 SOL rent + safety margin
             if (val >= vaultBalance - rentBuffer) { 
                 setShowWarning(true);
                 return;
             }
        }
        await executeTransaction();
    };

    const handlePercentage = (pct: number) =>
    {
        let balance = activeTab === 'deposit' ? walletBalance : vaultBalance;

        // Reserve 0.005 SOL for gas when depositing MAX
        if (activeTab === 'deposit' && pct === 1) {
            balance = Math.max(0, balance - 0.005);
        }

        const val = formatBalance(balance * pct);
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

            {isCorrupted ? (
                <GlassCard className="text-center py-16 px-8 space-y-8 border-[#EF4444]/30 shadow-2xl relative overflow-hidden">
                    {/* Background decoration */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#EF4444] to-transparent opacity-50" />

                    <div className="w-24 h-24 mx-auto bg-[#13141B] rounded-full flex items-center justify-center border border-[#EF4444]/30 shadow-inner">
                        <div className="w-16 h-16 bg-[#EF4444]/10 rounded-full flex items-center justify-center">
                            <RefreshCw size={32} className="text-[#EF4444]" />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <h3 className="text-2xl font-bold text-white">Account Error</h3>
                        <p className="text-[#94A3B8] text-sm max-w-xs mx-auto leading-relaxed">
                            Your account data is incompatible or corrupted. You need to reset the account to recover your funds (<strong>{formatBalance(vaultBalance)} SOL</strong>) and start fresh.
                        </p>
                    </div>

                    <NeonButton onClick={handleReset} isLoading={loading} className="w-full py-4 text-base font-bold tracking-wider !bg-[#EF4444] hover:!bg-[#DC2626] !text-white !shadow-[#EF4444]/30">
                        Reset & Recover Funds
                    </NeonButton>
                </GlassCard>
            ) : !isAccountCreated ? (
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

                    <input
                        type="number"
                        value={lockTime}
                        onChange={(e) => setLockTime(Number(e.target.value))}
                        placeholder="Lock Duration (seconds)"
                        // Hide this input visually if not used or keep it
                        className="hidden" // Hiding for now to clean up UI as strictly per request
                    />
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
                                        {activeTab === 'deposit' ? formatBalance(walletBalance) : formatBalance(vaultBalance)} SOL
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
                                <span className="text-white font-mono">{formatBalance(walletBalance)} SOL</span>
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
                                <span className="text-white font-mono">{formatBalance(vaultBalance)} SOL</span>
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


            {showWarning && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <GlassCard className="max-w-sm w-full space-y-6 border-[#F59E0B] shadow-2xl relative overflow-hidden p-6 animate-in fade-in zoom-in duration-200">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#F59E0B] to-transparent opacity-50" />
                        
                        <div className="w-16 h-16 mx-auto bg-[#F59E0B]/10 rounded-full flex items-center justify-center border border-[#F59E0B]/30">
                            <AlertTriangle size={32} className="text-[#F59E0B]" />
                        </div>

                        <div className="text-center space-y-2">
                            <h3 className="text-xl font-bold text-white">Closing Vault?</h3>
                            <p className="text-[#94A3B8] text-sm leading-relaxed">
                                You are withdrawing your full balance. This will <strong className="text-[#F59E0B]">close your vault account</strong>. You will need to initialize a new one to deposit again.
                            </p>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button 
                                onClick={() => setShowWarning(false)}
                                className="flex-1 py-3 rounded-xl font-bold text-white bg-[#2A3040] hover:bg-[#353C4F] transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={executeTransaction}
                                className="flex-1 py-3 rounded-xl font-bold text-black bg-[#F59E0B] hover:bg-[#D97706] transition-colors shadow-lg shadow-[#F59E0B]/20"
                            >
                                Withdraw All
                            </button>
                        </div>
                    </GlassCard>
                </div>
            )}
        </div>
    );
}
