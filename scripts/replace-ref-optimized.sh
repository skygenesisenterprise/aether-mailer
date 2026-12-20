#!/bin/bash
set -e

# Optimized script to replace aether-mailer, aether-mailer references with aether-mailer

REPO_ROOT="/home/liam/Bureau/enterprise/aether-mailer"
cd "$REPO_ROOT"

echo "Starting replacements..."
echo ""

# Pattern for file types
FILE_PATTERN="\( -name \"*.ts\" -o -name \"*.tsx\" -o -name \"*.js\" -o -name \"*.jsx\" -o -name \"*.json\" -o -name \"*.md\" -o -name \"*.yaml\" -o -name \"*.yml\" -o -name \"*.txt\" -o -name \"*.html\" -o -name \"*.css\" \)"

# Exclusion patterns
EXCLUDE_PATTERN="! -path \"./node_modules/*\" ! -path \"./.git/*\" ! -path \"./.pnpm-store/*\" ! -path \"*/node_modules/*\""

# Step 1: Replace aether-mailer (case-insensitive) with aether-mailer
echo "=== Step 1: Replacing aether-mailer ==="
find . -type f \( $FILE_PATTERN \) $EXCLUDE_PATTERN -exec grep -l "aether-mailer" {} + | while read -r file; do
    sed -i 's/aether-mailer/aether-mailer/gi' "$file"
done
echo "Step 1 completed"
echo ""

# Step 2: Replace AetherMailer (with space) with AetherMailer
echo "=== Step 2: Replacing AetherMailer ==="
find . -type f \( $FILE_PATTERN \) $EXCLUDE_PATTERN -exec grep -l "AetherMailer" {} + | while read -r file; do
    sed -i 's/AetherMailer/AetherMailer/g' "$file"
done
echo "Step 2 completed"
echo ""

# Step 3: Replace aether-mailer (case-insensitive) with aether-mailer
echo "=== Step 3: Replacing aether-mailer ==="
find . -type f \( $FILE_PATTERN \) $EXCLUDE_PATTERN -exec grep -l "aether-mailer" {} + | while read -r file; do
    sed -i 's/aether-mailer/aether-mailer/gi' "$file"
done
echo "Step 3 completed"
echo ""

# Step 4: Replace Aether Mailer (case-sensitive) with AetherMailer
echo "=== Step 4: Replacing Aether Mailer ==="
find . -type f \( $FILE_PATTERN \) $EXCLUDE_PATTERN -exec grep -l "Aether Mailer" {} + | while read -r file; do
    sed -i 's/Aether Mailer/AetherMailer/g' "$file"
done
echo "Step 4 completed"
echo ""

echo "All replacements completed!"
echo ""
echo "Checking for remaining references..."
echo ""

# Check for remaining references
REMAINING_ASTRON=$(grep -r "aether-mailer" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" --include="*.json" --include="*.md" --include="*.yaml" --include="*.yml" --include="*.txt" --include="*.html" --include="*.css" -l 2>/dev/null | grep -v node_modules | wc -l)
REMAINING_AETHER_MAILER=$(grep -r "aether-mailer" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" --include="*.json" --include="*.md" --include="*.yaml" --include="*.yml" --include="*.txt" --include="*.html" --include="*.css" -l 2>/dev/null | grep -v node_modules | wc -l)

echo "Remaining files with aether-mailer: $REMAINING_ASTRON"
echo "Remaining files with aether-mailer: $REMAINING_AETHER_MAILER"
