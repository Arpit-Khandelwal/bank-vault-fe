"use client";

import { Github, Twitter } from 'lucide-react';

export const Footer = () =>
{
    return (
        <footer className="w-full py-8 px-8 border-t border-[#2A3040] mt-auto bg-[#13141B]">
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-[#64748B]">
                <div className="flex items-center gap-2">
                    <span>Built by</span>
                    <a
                        href="https://github.com/arpit-khandelwal"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#94A3B8] hover:text-[#C7F284] transition-colors font-medium"
                    >
                        Arpit Khandelwal
                    </a>
                </div>

                <div className="flex items-center gap-6">
                    <a
                        href="https://github.com/arpit-khandelwal"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 hover:text-white transition-colors"
                    >
                        <Github size={16} />
                        <span>GitHub</span>
                    </a>
                    <a
                        href="https://twitter.com/arpitkhandelwa3"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 hover:text-white transition-colors"
                    >
                        <Twitter size={16} />
                        <span>Twitter</span>
                    </a>
                </div>

                <div className="text-xs text-[#475569]">
                    For educational purposes only.
                </div>
            </div>
        </footer>
    );
};
