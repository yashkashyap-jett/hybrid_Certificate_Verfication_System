"use client";

import { BrowserProvider, type Eip1193Provider } from "ethers";

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

/**
 * Safely obtain a BrowserProvider for MetaMask.
 *
 * Returns null if called in a non-browser context or if MetaMask is not
 * installed, so callers can show a friendly UI instead of throwing.
 */
export async function getBrowserProvider(): Promise<BrowserProvider | null> {
  if (typeof window === "undefined" || !window.ethereum) {
    return null;
  }
  return new BrowserProvider(window.ethereum);
}

/**
 * Get a signer from MetaMask, throwing a user-friendly error if MetaMask
 * is not available. Must be called from client-side event handlers only.
 */
export async function getSigner() {
  const provider = await getBrowserProvider();
  if (!provider) {
    throw new Error("MetaMask is not available. Please install MetaMask and refresh.");
  }
  // Request accounts if not already connected.
  await provider.send("eth_requestAccounts", []);
  return provider.getSigner();
}
