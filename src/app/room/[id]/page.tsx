"use client";

import { useSocket } from "@/hooks/useSocket";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { Message } from "@/types/message";
import { Navbar } from "@/components/Navbar";
import { Users, Copy, Check } from "lucide-react";

export default function RoomPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { socket, isConnected } = useSocket();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const roomId = params.id as string;
  const [username, setUsername] = useState("");
  const [roomLink, setRoomLink] = useState("");

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [participantCount, setParticipantCount] = useState(0);
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [tempUsername, setTempUsername] = useState("");

  useEffect(() => {
  setRoomLink(`${window.location.origin}/room/${roomId}`);

    const savedUsername = localStorage.getItem("jamchat_username");
    if (savedUsername) {
      setUsername(savedUsername);
    } else {
      setShowUsernameModal(true);
    }
  }, [roomId]);

  useEffect(() => {
    if (!socket || !isConnected || !username) return;

    socket.emit("join-room", { roomId, username });

    socket.on(
      "room-joined",
      ({
        participantCount: count,
        messages: history,
      }: {
        color: string;
        participantCount: number;
        messages: Message[];
      }) => {
        setParticipantCount(count);
        setMessages(history || []);
      }
    );

    socket.on("new-message", (message: Message) => {
      setMessages((prev) => [...prev, message]);
      if (message.username !== username) {
        playReceivedSound();
      }
    });

    socket.on("participant-count", (count: number) => {
      setParticipantCount(count);
    });

    return () => {
      socket.emit("leave-room", { roomId });
      socket.off("room-joined");
      socket.off("new-message");
      socket.off("participant-count");
    };
  }, [socket, isConnected, roomId, username]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (username && isConnected) {
      inputRef.current?.focus();
    }
  }, [username, isConnected]);

  const playReceivedSound = () => {
    if (document.hasFocus()) return;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    // First beep
    const osc1 = audioContext.createOscillator();
    const gain1 = audioContext.createGain();
    osc1.connect(gain1);
    gain1.connect(audioContext.destination);
    osc1.frequency.value = 600;
    osc1.type = 'sine';
    gain1.gain.setValueAtTime(0.15, audioContext.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    osc1.start(audioContext.currentTime);
    osc1.stop(audioContext.currentTime + 0.1);

    // Second beep
    const osc2 = audioContext.createOscillator();
    const gain2 = audioContext.createGain();
    osc2.connect(gain2);
    gain2.connect(audioContext.destination);
    osc2.frequency.value = 600;
    osc2.type = 'sine';
    gain2.gain.setValueAtTime(0.15, audioContext.currentTime + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.22);
    osc2.start(audioContext.currentTime + 0.12);
    osc2.stop(audioContext.currentTime + 0.22);
  };

  const playSentSound = () => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    // Single beep (same as received but just once)
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.frequency.value = 600;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.15, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    osc.start(audioContext.currentTime);
    osc.stop(audioContext.currentTime + 0.1);
  };

  const copyRoomLink = async () => {
    try {
      await navigator.clipboard.writeText(roomLink);
      setCopiedRoom(true);
      setTimeout(() => setCopiedRoom(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(roomLink);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleUsernameSubmit = () => {
    if (!tempUsername.trim()) return;
    setUsername(tempUsername);
    setShowUsernameModal(false);
    localStorage.setItem("jamchat_username", tempUsername);
  };

  const handleSendMessage = () => {
    if (!inputMessage.trim() || !socket) return;

    socket.emit("send-message", {
      roomId,
      text: inputMessage,
    });

    playSentSound();
    setInputMessage("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <>
      {showUsernameModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 dark:bg-[#191414]">
            <h2 className="mb-4 text-xl font-bold text-black dark:text-white">
              Enter your name
            </h2>
            <input
              type="text"
              placeholder="Display name"
              value={tempUsername}
              onChange={(e) => setTempUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleUsernameSubmit();
              }}
              className="mb-4 w-full rounded-lg border border-[#535353] bg-white px-4 py-3 text-black placeholder-[#B3B3B3] focus:border-[#1DB954] focus:outline-none dark:bg-[#191414] dark:text-white"
              maxLength={20}
              autoFocus
            />
            <button
              onClick={handleUsernameSubmit}
              disabled={!tempUsername.trim()}
              className="w-full rounded-lg bg-[#1DB954] px-6 py-3 font-semibold text-white! transition-colors hover:bg-[#1ed760] disabled:opacity-50"
            >
              Join Room
            </button>
          </div>
        </div>
      )}

      <div className="flex h-screen flex-col bg-white dark:bg-[#191414]">
        <Navbar />
        <div className="border-b border-[#535353] bg-white px-6 py-3 dark:bg-[#191414]">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sm text-[#535353] dark:text-[#B3B3B3]">Chatroom link:</span>
                <button
                  onClick={copyRoomLink}
                  className="w-fit text-left text-base text-[#1DB954] hover:underline"
                >
                  {roomLink}
                </button>
                <div className="relative">
                  <button
                    onClick={copyRoomLink}
                    className="rounded p-1 text-[#535353] transition-colors hover:bg-[#F5F5F5] dark:text-[#B3B3B3] dark:hover:bg-[#2A2A2A]"
                  >
                    {copiedRoom ? (
                      <Check className="h-3 w-3 text-[#1DB954]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                  {copiedRoom && (
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black px-2 py-1 text-xs text-white dark:bg-white dark:text-black">
                      Copied!
                    </div>
                  )}
                </div>
              </div>
              <p className="text-sm text-[#535353] dark:text-[#B3B3B3]">
                {username}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              {participantCount === 1 ? (
                <div className="text-sm text-[#535353] dark:text-[#B3B3B3]">
                  <p>No one else has joined this room yet.</p>
                  <p className="mt-1">
                    <span>Invite friends using </span>
                    <button
                      onClick={copyInviteLink}
                      className="inline-flex items-center gap-1 text-[#1DB954] hover:underline"
                    >
                      <span>this link</span>
                      {copiedInvite ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-[#535353] dark:text-[#B3B3B3]">
                  <Users className="h-4 w-4" />
                  <span>{participantCount} in this room</span>
                  <span
                    className={isConnected ? "text-[#1DB954]" : "text-red-500"}
                  >
                    {isConnected ? "●" : "○"}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

      <main className="flex-1 overflow-y-auto p-6">
        <div className="flex flex-col gap-4">
          {messages.map((msg) => {
            const isOwnMessage = msg.username === username;
            return (
              <div
                key={msg.id}
                className={`flex flex-col gap-1 ${isOwnMessage ? "items-end" : "items-start"}`}
              >
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: msg.color }}
                  >
                    {isOwnMessage ? "You" : msg.username}
                  </span>
                  <span className="text-xs text-[#B3B3B3]">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div
                  className="w-fit max-w-md rounded-lg border-l-4 bg-[#F5F5F5] px-4 py-2 dark:bg-[#2A2A2A]"
                  style={{ borderLeftColor: msg.color }}
                >
                  <p className="text-black dark:text-white">{msg.text}</p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="sticky bottom-0 border-t border-[#535353] bg-white p-4 dark:bg-[#191414]">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a message..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={!isConnected}
            className="flex-1 rounded-lg border border-[#535353] bg-white px-4 py-2 text-black placeholder-[#B3B3B3] focus:border-[#1DB954] focus:outline-none disabled:opacity-50 dark:bg-[#191414] dark:text-white"
          />
          <button
            onClick={handleSendMessage}
            disabled={!isConnected || !inputMessage.trim()}
            className="rounded-lg bg-[#1DB954] px-6 py-2 font-semibold text-white! transition-colors hover:bg-[#1ed760] disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </footer>
      </div>
    </>
  );
}
