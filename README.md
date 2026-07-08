# Hybrid Certificate Verification System

Final-year level, production-style hybrid certificate verification system built with:

- Next.js App Router (TypeScript)
- Tailwind CSS
- Solidity on Ethereum Sepolia
- IPFS (via Pinata)
- ethers.js v6 + MetaMask

The system verifies:

- College / university certificates via blockchain + IPFS.
- Coursera certificates via their public verification pages.
- LinkedIn Learning certificates via public certificate URLs.

## 1. Prerequisites (Mac)

On macOS you should have:

- Node.js 18+ and npm (install via Homebrew or nvm):

```bash
brew install node
```

- MetaMask installed in your browser and configured for the **Sepolia** testnet.
- A deployed instance of the `CertificateRegistry` smart contract on Sepolia.
- A Pinata account (or compatible IPFS pinning service) with a JWT.

## 2. Environment variables

Create a `.env.local` file in the project root with:

```bash
NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS=0xYourDeployedContractAddress
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your-key-or-other-rpc
NEXT_PUBLIC_IPFS_GATEWAY=https://ipfs.io/ipfs
IPFS_PINATA_JWT=your_pinata_jwt_token
```

- `NEXT_PUBLIC_CERTIFICATE_CONTRACT_ADDRESS`: Address of the deployed `CertificateRegistry`.
- `NEXT_PUBLIC_SEPOLIA_RPC_URL`: HTTPS RPC endpoint for Sepolia.
- `NEXT_PUBLIC_IPFS_GATEWAY`: Public gateway used to resolve IPFS CIDs in the UI.
- `IPFS_PINATA_JWT`: JWT from Pinata used by the backend API to upload PDFs to IPFS.

## 3. Install dependencies

From the project root:

```bash
npm install
```

## 4. Run the development server

```bash
npm run dev
```

Then open `http://localhost:3000` in your browser.

## 5. Core flows

### 5.1 Connect wallet

- Use the **Connect Wallet** button in the top navigation.
- MetaMask should prompt you to connect an account on Sepolia.

### 5.2 Upload / issue a college certificate

1. Navigate to `http://localhost:3000/upload`.
2. Fill in:
   - Certificate ID (string that will be hashed on-chain).
   - Student name.
   - Course / program.
   - Certificate PDF file.
3. Submit **Upload & Issue**.
4. The app will:
   - Upload the PDF to IPFS via `POST /api/upload` and get a CID.
   - Use MetaMask + ethers.js to call `issueCertificate` on the `CertificateRegistry` contract.
5. On success you will see a success toast and the form will reset.

### 5.3 Verify a college certificate

1. Navigate to `http://localhost:3000/verify`.
2. Under **College**, enter the same Certificate ID.
3. Click **Verify**.
4. The app calls `POST /api/verify` with `type: "college"` and queries the contract on Sepolia.
5. If the certificate exists, you will see:
   - REAL status toast.
   - Student name, course, IPFS link, and issuer address.
6. If it does not exist, you will see FAKE status.

### 5.4 Verify Coursera certificate

1. On `http://localhost:3000/verify`, under **Coursera**:
   - Paste a Coursera certificate URL **or** enter a certificate ID.
2. Click **Verify**.
3. The app calls `POST /api/verify` with `type: "coursera"`.
4. The backend fetches the public Coursera verification page and returns REAL or FAKE.

### 5.5 Verify LinkedIn Learning certificate

1. On `http://localhost:3000/verify`, under **LinkedIn Learning**:
   - Paste the public LinkedIn Learning certificate URL.
2. Click **Verify**.
3. The app calls `POST /api/verify` with `type: "linkedin"`.
4. The backend checks the URL structure and page accessibility and returns REAL or FAKE.

## 6. Smart contract

The Solidity contract lives in `contracts/CertificateRegistry.sol`.
It stores, per certificate ID (bytes32):

- Student name
- Course
- IPFS hash (CID)
- Issued timestamp
- Issuer address

Only the owner (admin) can issue new certificates.

## 7. Quality checks

To run lint and build checks:

```bash
npm run lint
npm run build
```

Both commands should succeed without errors when the environment variables are set correctly.
