import { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[])
{
    return twMerge(clsx(inputs));
}

interface NeonButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>
{
    children: ReactNode;
    variant?: 'primary' | 'secondary' | 'danger';
    isLoading?: boolean;
}

export const NeonButton = ({
    children,
    className,
    variant = 'primary',
    isLoading,
    disabled,
    ...props
}: NeonButtonProps) =>
{
    const variants = {
        primary: "bg-[#C7F284] text-black border-transparent hover:bg-[#B2D976] shadow-none",
        secondary: "bg-[#2A3040] text-white border-transparent hover:bg-[#353C4F] shadow-none",
        danger: "bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20",
    };

    return (
        <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={cn(
                "glass-button px-6 py-3 rounded-xl font-semibold tracking-wide uppercase text-sm",
                "flex items-center justify-center gap-2",
                "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none",
                variants[variant],
                className
            )}
            disabled={disabled || isLoading}
            onClick={props.onClick}
            type={props.type || "button"}
        >
            {isLoading ? (
                <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : children}
        </motion.button>
    );
};
