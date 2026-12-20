/** A v3 address is 56 base32 characters followed by the `.onion` suffix. */
export declare const ONION_ADDRESS_LENGTH = 56;
export declare const ONION_HOSTNAME_REGEX: RegExp;
export interface OnionIdentity {
    /** Public `.onion` address, safe to persist and display. */
    onionAddress: string;
    /** 32-byte ed25519 public key. */
    publicKey: Buffer;
    /** 64-byte expanded ed25519 secret key, as Tor expects on disk. */
    secretKey: Buffer;
}
export interface OnionIdentityFiles {
    /** Contents of Tor's `hs_ed25519_secret_key` file. */
    secretKey: Buffer;
    /** Contents of Tor's `hs_ed25519_public_key` file. */
    publicKey: Buffer;
    /** Contents of Tor's `hostname` file, including the trailing newline. */
    hostname: Buffer;
}
/** RFC 4648 base32, without padding when the input is a whole number of groups. */
export declare const base32Encode: (input: Buffer) => string;
export declare const base32Decode: (input: string) => Buffer;
/** Derive the ed25519 public key of a 32-byte seed. */
export declare const ed25519PublicKeyFromSeed: (seed: Buffer) => Buffer;
/**
 * Tor stores the *expanded* ed25519 secret key: the SHA-512 of the seed with
 * the standard clamping applied, which is the 64 bytes its ref10
 * implementation consumes.
 */
export declare const expandEd25519SecretKey: (seed: Buffer) => Buffer;
/** `base32(PUBKEY | CHECKSUM | VERSION).onion` for a 32-byte public key. */
export declare const deriveOnionAddress: (publicKey: Buffer) => string;
/** Generate a brand new v3 onion identity from a fresh random seed. */
export declare const generateOnionIdentity: () => OnionIdentity;
/** Serialize an identity into the three files Tor expects in `HiddenServiceDir`. */
export declare const onionIdentityFiles: (identity: OnionIdentity) => OnionIdentityFiles;
/** Cheap shape check, used before an address is stored or displayed. */
export declare const isOnionHostname: (value: string | null | undefined) => value is string;
/** Structural check: shape **and** checksum of a v3 address. */
export declare const isValidOnionAddress: (value: string | null | undefined) => boolean;
