"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";

export default function Home() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [jamLink, setJamLink] = useState("");
  const [error, setError] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);
  const jamLinkInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedUsername = localStorage.getItem("jamchat_username");
    if (savedUsername) {
      setDisplayName(savedUsername);
      jamLinkInputRef.current?.focus();
    } else {
      nameInputRef.current?.focus();
    }
  }, []);

  const extractRoomId = (link: string): string | null => {
    const match = link.match(/spotify\.link\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  };

  const handleJoinRoom = () => {
    setError("");

    if (!displayName.trim()) {
      setError("Please enter a display name");
      return;
    }

    if (!jamLink.trim()) {
      setError("Please paste a Spotify Jam link");
      return;
    }

    const roomId = extractRoomId(jamLink);
    if (!roomId) {
      setError("Invalid Spotify Jam link");
      return;
    }

    localStorage.setItem("jamchat_username", displayName);

    router.push(`/room/${roomId}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white font-sans dark:bg-[#191414]">
      <Navbar />
      <main className="flex flex-1 items-center justify-center">
        <div className="flex w-full max-w-md flex-col gap-6 p-8">
          <div className="flex flex-col items-center gap-2">
            <h1 className="text-4xl font-bold text-black dark:text-white">
              JamChat
            </h1>
            <p className="text-base text-[#535353] dark:text-[#B3B3B3]">
              Self-destructing chat for Spotify Jams
            </p>
            <p className="text-sm text-[#535353] dark:text-[#B3B3B3]">
              Messages auto-delete after 5 hours of inactivity
            </p>
          </div>

          <div className="flex flex-col gap-4">
          <input
            ref={nameInputRef}
            type="text"
            placeholder="Enter display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleJoinRoom();
            }}
            className="rounded-lg border border-[#535353] bg-white px-4 py-3 text-black placeholder-[#B3B3B3] focus:border-[#1DB954] focus:outline-none dark:bg-[#191414] dark:text-white"
            maxLength={20}
          />

          <input
            ref={jamLinkInputRef}
            type="text"
            placeholder="Paste Spotify Jam link"
            value={jamLink}
            onChange={(e) => setJamLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleJoinRoom();
            }}
            className="rounded-lg border border-[#535353] bg-white px-4 py-3 text-black placeholder-[#B3B3B3] focus:border-[#1DB954] focus:outline-none dark:bg-[#191414] dark:text-white"
          />

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}

          <button
            onClick={handleJoinRoom}
            className="rounded-lg bg-[#1DB954] px-6 py-3 font-semibold !text-white transition-colors hover:bg-[#1ed760]"
          >
            Join Room
          </button>

          <p className="text-center text-xs text-[#535353] dark:text-[#B3B3B3]">
            Example: https://spotify.link/u9KGLbTzSYb
          </p>
          </div>
        </div>
      </main>
    </div>
  );
}
