// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title CertificateRegistry
/// @notice Stores and verifies college/university certificates on-chain using IPFS hashes.
/// @dev Optimized for simple storage and lookup by a bytes32 certificate ID.
contract CertificateRegistry {
    struct Certificate {
        bytes32 id; // hashed certificate identifier
        string studentName;
        string course;
        string ipfsHash; // IPFS CID of the certificate PDF
        uint256 issuedAt; // unix timestamp
        address issuer; // address that issued the certificate (admin)
    }

    /// @notice Owner/admin address allowed to issue certificates.
    address public owner;

    /// @dev Mapping from certificate ID hash to stored certificate.
    mapping(bytes32 => Certificate) private certificates;

    event CertificateIssued(
        bytes32 indexed id,
        string studentName,
        string course,
        string ipfsHash,
        uint256 issuedAt,
        address indexed issuer
    );

    error NotOwner();
    error CertificateAlreadyExists();
    error InvalidCertificateId();

    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert NotOwner();
        }
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /// @notice Transfer contract ownership to a new admin.
    /// @param newOwner The new owner address.
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid new owner");
        owner = newOwner;
    }

    /// @notice Issue a new certificate and store its metadata on-chain.
    /// @dev Reverts if a certificate with the same ID already exists.
    /// @param id The bytes32 certificate ID (typically keccak256 hash of an off-chain string ID).
    /// @param studentName The full name of the student.
    /// @param course The course or program name.
    /// @param ipfsHash The IPFS CID of the certificate PDF.
    function issueCertificate(
        bytes32 id,
        string calldata studentName,
        string calldata course,
        string calldata ipfsHash
    ) external onlyOwner {
        if (id == bytes32(0)) {
            revert InvalidCertificateId();
        }
        if (certificates[id].issuedAt != 0) {
            revert CertificateAlreadyExists();
        }

        Certificate memory cert = Certificate({
            id: id,
            studentName: studentName,
            course: course,
            ipfsHash: ipfsHash,
            issuedAt: block.timestamp,
            issuer: msg.sender
        });

        certificates[id] = cert;

        emit CertificateIssued(
            id,
            studentName,
            course,
            ipfsHash,
            cert.issuedAt,
            cert.issuer
        );
    }

    /// @notice Get certificate details by ID.
    /// @param id The bytes32 certificate ID.
    /// @return exists Whether the certificate exists.
    /// @return studentName The stored student name.
    /// @return course The stored course name.
    /// @return ipfsHash The stored IPFS CID.
    /// @return issuedAt The stored issuance timestamp.
    /// @return issuer The stored issuer address.
    function getCertificate(bytes32 id)
        external
        view
        returns (
            bool exists,
            string memory studentName,
            string memory course,
            string memory ipfsHash,
            uint256 issuedAt,
            address issuer
        )
    {
        Certificate memory cert = certificates[id];
        if (cert.issuedAt == 0) {
            return (false, "", "", "", 0, address(0));
        }
        return (
            true,
            cert.studentName,
            cert.course,
            cert.ipfsHash,
            cert.issuedAt,
            cert.issuer
        );
    }

    /// @notice Check if a certificate exists for the given ID.
    /// @param id The bytes32 certificate ID.
    function certificateExists(bytes32 id) external view returns (bool) {
        return certificates[id].issuedAt != 0;
    }
}
