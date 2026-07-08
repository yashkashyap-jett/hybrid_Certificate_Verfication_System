import { Contract, type Provider, type Signer, keccak256, toUtf8Bytes } from "ethers";

// Minimal ABI for the CertificateRegistry contract.
// Includes only the functions and events used by the frontend.
export const CERTIFICATE_REGISTRY_ABI = [
  {
    type: "function",
    name: "issueCertificate",
    stateMutability: "nonpayable",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "studentName", type: "string" },
      { name: "course", type: "string" },
      { name: "ipfsHash", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getCertificate",
    stateMutability: "view",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [
      { name: "exists", type: "bool" },
      { name: "studentName", type: "string" },
      { name: "course", type: "string" },
      { name: "ipfsHash", type: "string" },
      { name: "issuedAt", type: "uint256" },
      { name: "issuer", type: "address" },
    ],
  },
  {
    type: "function",
    name: "certificateExists",
    stateMutability: "view",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [{ name: "exists", type: "bool" }],
  },
  {
    type: "event",
    name: "CertificateIssued",
    inputs: [
      { name: "id", type: "bytes32", indexed: true },
      { name: "studentName", type: "string", indexed: false },
      { name: "course", type: "string", indexed: false },
      { name: "ipfsHash", type: "string", indexed: false },
      { name: "issuedAt", type: "uint256", indexed: false },
      { name: "issuer", type: "address", indexed: true },
    ],
    anonymous: false,
  },
] as const;

export type CertificateContract = Contract;

function getContractAddress(): string {
  const address = process.env.NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS;
  if (!address) {
    throw new Error(
      "NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS is not set. Configure it in .env.local."
    );
  }
  return address;
}

export function getCertificateContract(signerOrProvider: Signer | Provider): CertificateContract {
  const address = getContractAddress();
  return new Contract(address, CERTIFICATE_REGISTRY_ABI, signerOrProvider);
}

/**
 * Hash a human-readable certificate ID string into a bytes32 ID used on-chain.
 * This should match the Solidity expectation of a bytes32 identifier.
 */
export function hashCertificateId(rawId: string): string {
  if (!rawId) {
    throw new Error("Certificate ID cannot be empty");
  }
  // Use keccak256 of UTF-8 bytes to keep things deterministic and safe.
  return keccak256(toUtf8Bytes(rawId));
}
