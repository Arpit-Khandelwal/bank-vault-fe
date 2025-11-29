import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[])
{
    return twMerge(clsx(inputs));
}

interface GlassCardProps
{
    children: ReactNode;
    className?: string;
    hoverEffect?: boolean;
}

export const GlassCard = ({ children, className, hoverEffect = false }: GlassCardProps) =>
{
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className={cn(
                "pro-card p-6 relative overflow-hidden",
                hoverEffect && "hover:border-[#C7F284]/50 transition-colors duration-300",
                className
            )}
        >
            {children}
        </motion.div>
    );
};
