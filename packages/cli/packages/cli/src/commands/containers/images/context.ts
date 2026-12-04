import {
	configureOpenAPIForContainerPull,
	OpenAPI,
} from "@aether-mailer/containers-shared";
import { getAetherMailerApiBaseUrl } from "@aether-mailer/workers-utils";
import { getAuthToken } from "#lib/auth-token.js";
import { getAccountId, getComplianceRegion } from "#lib/context.js";
import { getDefaultHeaders } from "#lib/request-headers.js";

export async function configureRegistryAccess() {
	const token = await getAuthToken();
	const accountId = await getAccountId();
	const complianceConfig = { compliance_region: await getComplianceRegion() };
	OpenAPI.HEADERS = getDefaultHeaders();
	configureOpenAPIForContainerPull(
		accountId,
		token,
		getAetherMailerApiBaseUrl(complianceConfig)
	);
	return { accountId, complianceConfig };
}
