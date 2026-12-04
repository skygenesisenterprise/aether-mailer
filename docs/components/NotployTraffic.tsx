import Script from "next/script";

/**
 * Loads the first-party aether-mailer Traffic Manager instrumentation.
 *
 * Same collector script as the marketing site
 * (`apps/aether-mailer/public/traffic.js`), pointed at the docs property key. The docs
 * application is a Next.js App Router app, and the script tracks client-side
 * route changes itself (patched history APIs + `popstate`), so no
 * router-specific hook is needed here.
 *
 * Renders nothing when the Traffic Manager is not configured for this
 * environment.
 */
export const aether-mailerTraffic = () => {
	const propertyKey = process.env.NEXT_PUBLIC_aether-mailer_TRAFFIC_KEY;
	const endpoint = process.env.NEXT_PUBLIC_aether-mailer_TRAFFIC_ENDPOINT;

	if (!propertyKey || !endpoint) {
		return null;
	}

	return (
		<Script
			id="aether-mailer-traffic"
			strategy="afterInteractive"
			src={`${endpoint.replace(/\/+$/, "")}/traffic.js`}
			data-property-key={propertyKey}
			data-endpoint={endpoint.replace(/\/+$/, "")}
		/>
	);
};
