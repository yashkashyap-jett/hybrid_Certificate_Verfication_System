"use client";

import { useEffect, useState } from "react";
import { getBrowserProvider } from "@/lib/metamask";

export function ConnectWalletButton() {
  const [address, setAddress] = useState<string | null>(null);
  const [hasMetaMask, setHasMetaMask] = useState<boolean | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Try to eagerly read the currently connected account, if any.
    async function load() {
      try {
        const provider = await getBrowserProvider();
        if (!provider) {
          setHasMetaMask(false);
          return;
        }
        setHasMetaMask(true);
        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
          setAddress(accounts[0].address);
        }
      } catch (err) {
        console.error("MetaMask detection error", err);
        setHasMetaMask(false);
      }
    }
    void load();
  }, []);

  async function handleConnect() {
    setError(null);
    setConnecting(true);
    try {
      const provider = await getBrowserProvider();
      if (!provider) {
        setHasMetaMask(false);
        setError("MetaMask is not installed. Please install MetaMask and try again.");
        return;
      }
      await provider.send("eth_requestAccounts", []);
      const accounts = await provider.listAccounts();
      if (accounts.length > 0) {
        setAddress(accounts[0].address);
      }
    } catch (err) {
      setError("Failed to connect MetaMask. Please check your wallet.");
      console.error(err);
    } finally {
      setConnecting(false);
    }
  }

  if (address) {
    const short = `${address.slice(0, 6)}...${address.slice(-4)}`;
    return (
      <button
        type="button"
        className="rounded-full border border-emerald-500/60 bg-emerald-900/40 px-3 py-1 text-xs font-medium text-emerald-100"
        disabled
      >
        Connected: {short}
      </button>
    );
  }

  // MetaMask not detected
  if (hasMetaMask === false && !address) {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noreferrer"
        className="rounded-full border border-amber-500/60 bg-amber-900/40 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-amber-900"
      >
        Install MetaMask
      </a>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleConnect}
        disabled={connecting}
        className="rounded-full border border-sky-500/60 bg-sky-900/40 px-3 py-1 text-xs font-medium text-sky-100 hover:bg-sky-900 disabled:opacity-60"
      >
        {connecting ? "Connecting..." : "Connect Wallet"}
      </button>
      {error && <span className="text-[10px] text-rose-300">{error}</span>}
    </div>
  );
}
