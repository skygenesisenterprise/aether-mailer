#!/bin/bash
set -e

REPO_ROOT="/home/liam/Bureau/enterprise/aether-mailer"
cd "$REPO_ROOT"

echo "Starting replacements..."
echo ""

# Step 1: Replace aether-mailer (case-insensitive) with aether-mailer
echo "=== Step 1: Replacing aether-mailer ==="
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "aether-mailer" {} + | while read -r file; do
    echo "  Replacing in: $file"
    sed -i 's/aether-mailer/aether-mailer/gi' "$file"
done
echo "Step 1 completed"
echo ""

# Step 2: Replace AetherMailer (with space) with AetherMailer
echo "=== Step 2: Replacing AetherMailer ==="
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "AetherMailer" {} + | while read -r file; do
    echo "  Replacing in: $file"
    sed -i 's/AetherMailer/AetherMailer/g' "$file"
done
echo "Step 2 completed"
echo ""

# Step 3: Replace aether-mailer (case-insensitive) with aether-mailer
echo "=== Step 3: Replacing aether-mailer ==="
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "aether-mailer" {} + | while read -r file; do
    echo "  Replacing in: $file"
    sed -i 's/aether-mailer/aether-mailer/gi' "$file"
done
echo "Step 3 completed"
echo ""

echo "All replacements completed!"
echo ""

# Count remaining references
REMAINING_ASTRON=$(find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "aether-mailer" {} + | wc -l)

REMAINING_AETHER_MAILER=$(find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "aether-mailer" {} + | wc -l)

echo "Remaining files with aether-mailer: $REMAINING_ASTRON"
echo "Remaining files with aether-mailer: $REMAINING_AETHER_MAILER"
