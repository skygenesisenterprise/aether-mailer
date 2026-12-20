import "reflect-metadata";
import { X509Certificate as Certificate, SubjectAlternativeNameExtension } from "@peculiar/x509";
import { rootCertificates } from "node:tls";
import { createPrivateKey, X509Certificate, createHash } from "node:crypto";
import forge from "node-forge";

export interface CertificateSubjectAltNames {
	dnsNames: string[];
	ipAddresses: string[];
}

export interface ParsedCertificate {
	subject: string;
	commonName: string | null;
	issuer: string;
	serialNumber: string;
	notBefore: Date;
	notAfter: Date;
	publicKeyFingerprint: string;
	san: CertificateSubjectAltNames;
	/** Every hostname the certificate can be served for, CN included. */
	hostnames: string[];
}

export interface CertificateValidationOptions {
	/** Hostnames the certificate must cover, e.g. the domains using it. */
	requiredHostnames?: string[];
	/** Refuse certificates that are expired or not valid yet. Default true. */
	requireValidPeriod?: boolean;
	/** Days of remaining validity below which the certificate is reported as expiring. Default 30. */
	expiringWithinDays?: number;
}

export interface CertificateValidationResult {
	valid: boolean;
	certificate: ParsedCertificate | null;
	errors: string[];
	warnings: string[];
	expired: boolean;
	expiringSoon: boolean;
	/** Hostnames from `requiredHostnames` not covered by the certificate SANs. */
	missingHostnames: string[];
}

const PEM_CERTIFICATE = /-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g;

const firstCertificatePem = (pem: string): string => {
	const block = pem.match(PEM_CERTIFICATE);
	if (!block) {
		throw new Error("No PEM certificate found");
	}
	return block[0];
};
const PEM_PRIVATE_KEY =
	/-----BEGIN (?:RSA |EC |ENCRYPTED )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |ENCRYPTED )?PRIVATE KEY-----/;

const normalizeHostname = (hostname: string) =>
	hostname.trim().toLowerCase().replace(/\.$/, "");

/**
 * CN fallback for certificates issued before SANs were mandatory (and for the
 * rare single-host certs that omit them). A CN is only honoured when it looks
 * like a hostname, never when it is an email address.
 */
const commonNameAsHostname = (commonName: string | null) => {
	if (!commonName) return null;
	const value = normalizeHostname(commonName);
	if (value.includes("@") || !value.includes(".")) return null;
	return value;
};

/**
 * Wildcard matching per RFC 6125: a single leading `*` label matches exactly one
 * label, so `*.example.com` covers `a.example.com` but not `a.b.example.com`.
 */
export const hostnameMatchesCertificate = (
	hostname: string,
	pattern: string,
): boolean => {
	const host = normalizeHostname(hostname);
	const candidate = normalizeHostname(pattern);
	if (host === candidate) return true;
	if (!candidate.startsWith("*.")) return false;
	const suffix = candidate.slice(2);
	if (!host.endsWith(`.${suffix}`)) return false;
	const prefix = host.slice(0, host.length - suffix.length - 1);
	return prefix.length > 0 && !prefix.includes(".");
};

export const parseCertificate = (pem: string): ParsedCertificate => {
 const block = firstCertificatePem(pem);
 const cert = new Certificate(block);
 const leaf = new X509Certificate(block);
 const names = cert.getExtension(SubjectAlternativeNameExtension)?.names.items ?? [];
 const dnsNames = names.filter(n=>n.type === "dns").map(n=>normalizeHostname(n.value));
 const ipAddresses = names.filter(n=>n.type === "ip").map(n=>n.value);
 const commonName = cert.subjectName.getField("CN")[0] ?? null;
 const fallback = commonNameAsHostname(commonName);
 return { subject:commonName ?? "",commonName,issuer:cert.issuerName.getField("CN")[0] ?? cert.issuer,
  serialNumber:cert.serialNumber, notBefore:cert.notBefore,notAfter:cert.notAfter,
  publicKeyFingerprint:createHash("sha256").update(leaf.publicKey.export({format:"der",type:"spki"})).digest("hex"),
  san:{dnsNames,ipAddresses},hostnames:names.length || !fallback ? [...new Set(dnsNames)] : [fallback] };
};

export function verifyChain(pem:string, requireTrust=false, roots:readonly string[]=rootCertificates) {
 const chain=(pem.match(PEM_CERTIFICATE)??[]).map(block=>new X509Certificate(block));
 const last=chain.at(-1);
 if (!last || pem.replace(PEM_CERTIFICATE,"").trim()) return false;
 const issuedBy = (child:X509Certificate,parent:X509Certificate)=> parent.ca && child.checkIssued(parent) && child.verify(parent.publicKey);
 for (const [i,cert] of chain.entries()) {
  const parent=chain[i+1];
  if (parent && !issuedBy(cert,parent)) return false;
  if ((requireTrust || i>0) && (Date.parse(cert.validFrom)>Date.now() || Date.parse(cert.validTo)<=Date.now())) return false;
 }
 return !requireTrust || roots.some(root=>issuedBy(last,new X509Certificate(root)));
}

/**
 * Parses a private key and derives its public key so it can be compared with the
 * certificate. Accepts PKCS#1, PKCS#8 and SEC1 keys.
 */
export const parsePrivateKey = (
	pem: string,
	passphrase?: string,
): forge.pki.rsa.PrivateKey | forge.pki.PrivateKey => {
	if (!PEM_PRIVATE_KEY.test(pem)) {
		throw new Error("No PEM private key found");
	}
	try {
		return forge.pki.privateKeyFromPem(pem);
	} catch (error) {
		throw new Error(
			`Could not parse the private key: ${
				(error as Error).message || "the key is encrypted or in an unsupported format"
			}`,
		);
	}
};

export const privateKeyMatchesCertificate = (certificatePem:string,privateKeyPem:string) =>
 new X509Certificate(firstCertificatePem(certificatePem)).checkPrivateKey(createPrivateKey(privateKeyPem));

/**
 * Validates an imported certificate chain and key. Never throws: every problem
 * is reported so the UI can explain exactly why an upload was rejected.
 */
export const validateCertificate = (
	certificateData: string,
	privateKey: string,
	options: CertificateValidationOptions = {},
): CertificateValidationResult => {
	const errors: string[] = [];
	const warnings: string[] = [];
	const {
		requiredHostnames = [],
		requireValidPeriod = true,
		expiringWithinDays = 30,
	} = options;

	let certificate: ParsedCertificate | null = null;

	try {
		certificate = parseCertificate(certificateData);
	} catch (error) {
		return {
			valid: false,
			certificate: null,
			errors: [(error as Error).message],
			warnings,
			expired: false,
			expiringSoon: false,
			missingHostnames: requiredHostnames,
		};
	}

	if (!privateKey.trim()) {
		errors.push("A private key is required");
	} else {
		try {
			if (!privateKeyMatchesCertificate(certificateData, privateKey)) {
				errors.push("The private key does not match the certificate");
			}
		} catch (error) {
			errors.push((error as Error).message);
		}
	}

	const now = Date.now();
	const expired = certificate.notAfter.getTime() < now;
	const notYetValid = certificate.notBefore.getTime() > now;
	const daysRemaining = Math.floor(
		(certificate.notAfter.getTime() - now) / 1000 / 60 / 60 / 24,
	);
	const expiringSoon = !expired && daysRemaining <= expiringWithinDays;

	if (requireValidPeriod) {
		if (expired) {
			errors.push(
				`The certificate expired on ${certificate.notAfter.toISOString().slice(0, 10)}`,
			);
		}
		if (notYetValid) {
			errors.push(
				`The certificate is not valid before ${certificate.notBefore
					.toISOString()
					.slice(0, 10)}`,
			);
		}
	}

	if (expiringSoon) {
		warnings.push(
			`The certificate expires in ${daysRemaining} day(s) (${certificate.notAfter
				.toISOString()
				.slice(0, 10)})`,
		);
	}

 try {
  if (!verifyChain(certificateData)) errors.push("Invalid certificate chain");
 } catch { errors.push("Invalid certificate chain"); }

	if (!certificate.hostnames.length) {
		warnings.push(
			"The certificate has no subject alternative name, so it can only be matched by common name",
		);
	}

	const missingHostnames = requiredHostnames.filter(
		(hostname) =>
			!certificate?.hostnames.some((pattern) =>
				hostnameMatchesCertificate(hostname, pattern),
			),
	);

	if (missingHostnames.length) {
		errors.push(`The certificate does not cover: ${missingHostnames.join(", ")}`);
	}

	return {
		valid: errors.length === 0,
		certificate,
		errors,
		warnings,
		expired,
		expiringSoon,
		missingHostnames,
	};
};

/**
 * Whether a certificate can serve a hostname. IP addresses are matched against
 * the IP SANs, hostnames against the DNS SANs and the common name.
 */
export const certificateCoversHostname = (
	certificate: ParsedCertificate,
	hostname: string,
): boolean => {
	const host = normalizeHostname(hostname);
	if (certificate.san.ipAddresses.includes(host)) return true;
	return certificate.hostnames.some((pattern) =>
		hostnameMatchesCertificate(host, pattern),
	);
};

export interface CertificateChainEntry {
	index: number;
	isLeaf: boolean;
	commonName: string | null;
	issuer: string;
	notAfter: string | null;
	daysUntilExpiration: number | null;
	unparsable: boolean;
}

/**
 * Describes every certificate of a bundled chain, leaf first. Intermediates are
 * reported individually because a chain that expires before its leaf breaks
 * clients long after the leaf itself looks healthy.
 */
export const getCertificateChainDetails = (
	pem: string,
	now = new Date(),
): CertificateChainEntry[] =>
	(pem.match(PEM_CERTIFICATE) ?? []).map((block, index) => {
		try {
			const parsed = parseCertificate(block);
			return {
				index,
				isLeaf: index === 0,
				commonName: parsed.commonName,
				issuer: parsed.issuer,
				notAfter: parsed.notAfter.toISOString(),
				daysUntilExpiration: Math.floor(
					(parsed.notAfter.getTime() - now.getTime()) / 1000 / 60 / 60 / 24,
				),
				unparsable: false,
			};
		} catch {
			return {
				index,
				isLeaf: index === 0,
				commonName: null,
				issuer: "",
				notAfter: null,
				daysUntilExpiration: null,
				unparsable: true,
			};
		}
	});
