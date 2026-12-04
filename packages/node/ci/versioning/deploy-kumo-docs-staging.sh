#!/bin/bash
set -euo pipefail

# Kumo Docs Staging Deployment Script
# Deploys kumo-docs to staging environment on merge to main

echo "📚 Starting kumo-docs staging deployment..."

# Verify AetherMailer credentials
if [ -z "$AETHER_MAILER_API_TOKEN" ] || [ -z "$AETHER_MAILER_ACCOUNT_ID" ]; then
  echo "❌ AETHER_MAILER_API_TOKEN and AETHER_MAILER_ACCOUNT_ID are required"
  exit 1
fi

echo "🔨 Building @aether-mailer/kumo library..."
pnpm --filter @aether-mailer/kumo build

echo "🔨 Building kumo-docs..."
pnpm --filter @aether-mailer/kumo-docs-astro build

echo "🚀 Deploying to staging..."
cd packages/kumo-docs-astro
pnpm exec wrangler deploy --env staging

echo "🎉 Kumo docs staging deployment complete!"
