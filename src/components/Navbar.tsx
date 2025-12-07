"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <nav className="border-b border-[#535353] bg-white px-6 py-4 dark:bg-[#191414]">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-black dark:text-white hover:text-[#1DB954] dark:hover:text-[#1DB954] transition-colors">
            JamChat
          </Link>
          <div className="h-10 w-10" />
        </div>
      </nav>
    );
  }

  return (
    <nav className="border-b border-[#535353] bg-white px-6 py-4 dark:bg-[#191414]">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-2xl font-bold text-black dark:text-white hover:text-[#1DB954] dark:hover:text-[#1DB954] transition-colors">
          JamChat
        </Link>
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="rounded-lg p-2 text-[#535353] transition-colors hover:bg-[#F5F5F5] dark:text-[#B3B3B3] dark:hover:bg-[#2A2A2A]"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </button>
      </div>
    </nav>
  );
}
