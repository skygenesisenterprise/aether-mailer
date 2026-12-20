export declare const ENCRYPTION_KEY_BACKUP_FILE = "encryption.key";
export declare const exportEncryptionKeys: () => string;
export declare const isEncrypted: (value: string) => boolean;
export declare const encryptValue: (value: string) => string;
export declare const decryptValue: (value: string) => string;
