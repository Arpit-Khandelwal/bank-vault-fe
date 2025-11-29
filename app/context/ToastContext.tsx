"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check, AlertCircle, Info, ExternalLink, RefreshCw } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast
{
    id: string;
    message: string;
    type: ToastType;
    duration?: number;
    txSignature?: string;
}

interface ToastContextType
{
    addToast: (toast: Omit<Toast, 'id'>) => void;
    removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode })
{
    const [toasts, setToasts] = useState<Toast[]>([]);

    const addToast = useCallback((toast: Omit<Toast, 'id'>) =>
    {
        const id = Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { ...toast, id }]);
    }, []);

    const removeToast = useCallback((id: string) =>
    {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ addToast, removeToast }}>
            {children}
            <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 pointer-events-none p-4 md:max-w-[420px] w-full">
                <AnimatePresence mode="popLayout">
                    {toasts.map((toast) => (
                        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

const getExplorerUrl = (path: string, type: 'tx' | 'address') =>
{
    return `https://orb.helius.dev/${type === 'tx' ? 'tx' : 'address'}/${path}?cluster=devnet`;
};

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void })
{
    useEffect(() =>
    {
        const duration = toast.duration || 15000; // Default 15s as requested
        const timer = setTimeout(() =>
        {
            onRemove(toast.id);
        }, duration);

        return () => clearTimeout(timer);
    }, [toast.id, toast.duration, onRemove]);

    const variants = {
        initial: { opacity: 0, y: 50, scale: 0.9 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, scale: 0.9, transition: { duration: 0.2 } }
    };

    const getIcon = () =>
    {
        switch (toast.type) {
            case 'success':
                return <RefreshCw size={18} className="animate-spin-slow" />;
            case 'error':
                return <X size={18} />;
            case 'warning':
                return <AlertCircle size={18} />;
            case 'info':
            default:
                return <Info size={18} />;
        }
    };

    const getColors = () =>
    {
        switch (toast.type) {
            case 'success':
                return {
                    bg: 'bg-[#1C212E]',
                    border: 'border-[#C7F284]/20',
                    iconBg: 'bg-[#C7F284]/10',
                    iconColor: 'text-[#C7F284]',
                    titleColor: 'text-[#C7F284]'
                };
            case 'error':
                return {
                    bg: 'bg-[#1C212E]',
                    border: 'border-red-500/20',
                    iconBg: 'bg-red-500/10',
                    iconColor: 'text-red-500',
                    titleColor: 'text-red-500'
                };
            case 'warning':
                return {
                    bg: 'bg-[#1C212E]',
                    border: 'border-yellow-500/20',
                    iconBg: 'bg-yellow-500/10',
                    iconColor: 'text-yellow-500',
                    titleColor: 'text-yellow-500'
                };
            default:
                return {
                    bg: 'bg-[#1C212E]',
                    border: 'border-blue-500/20',
                    iconBg: 'bg-blue-500/10',
                    iconColor: 'text-blue-500',
                    titleColor: 'text-blue-500'
                };
        }
    };

    const colors = getColors();

    return (
        <motion.div
            layout
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="pointer-events-auto w-full"
        >
            <div className={`${colors.bg} border ${colors.border} text-white p-4 rounded-xl shadow-2xl flex items-start gap-4 backdrop-blur-md`}>
                <div className={`${colors.iconBg} p-2 rounded-full ${colors.iconColor} mt-0.5 shrink-0`}>
                    {getIcon()}
                </div>
                <div className="flex-1 space-y-1 min-w-0">
                    <h4 className={`font-bold ${colors.titleColor} text-sm capitalize`}>
                        {toast.type === 'success' ? 'Success' : toast.type}
                    </h4>
                    <p className="text-xs text-[#94A3B8] leading-relaxed break-words">
                        {toast.message}
                    </p>
                    {toast.txSignature && (
                        <a
                            href={getExplorerUrl(toast.txSignature, 'tx')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-[#94A3B8] hover:text-white flex items-center gap-1 transition-colors group mt-2 w-fit"
                        >
                            View on Helius Explorer
                            <ExternalLink size={10} className="opacity-50 group-hover:opacity-100" />
                        </a>
                    )}
                </div>
                <button
                    onClick={() => onRemove(toast.id)}
                    className="text-[#64748B] hover:text-white transition-colors p-1 shrink-0 -mt-1 -mr-1"
                >
                    <X size={16} />
                </button>
            </div>
        </motion.div>
    );
}

export function useToast()
{
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
}
