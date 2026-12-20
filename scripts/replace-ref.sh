#!/bin/bash
set -e

# Script to replace aether-mailer, aether-mailer, and discord references with aether-mailer

REPO_ROOT="/home/liam/Bureau/enterprise/aether-mailer"
cd "$REPO_ROOT"

echo "Starting replacements..."
echo ""

# Function to replace in files
replace_in_files() {
    local pattern=$1
    local replacement=$2
    local file_pattern=$3
    local description=$4
    
    echo "Replacing: $description"
    echo "Pattern: $pattern -> $replacement"
    
    # Find all files matching the pattern, excluding node_modules and .git
    find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
        ! -path "./node_modules/*" \
        ! -path "./.git/*" \
        ! -path "./.pnpm-store/*" \
        ! -path "*/node_modules/*" \
        -exec grep -l "$pattern" {} + | while read -r file; do
        echo "  Processing: $file"
        sed -i "s/$pattern/$replacement/g" "$file"
    done
    
    echo "Completed: $description"
    echo ""
}

# Step 1: Replace aether-mailer (case-insensitive)
echo "=== Step 1: Replacing aether-mailer ==="
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "aether-mailer" {} + | while read -r file; do
    echo "  Processing: $file"
    sed -i 's/aether-mailer/aether-mailer/gi' "$file"
done

echo "Step 1 completed"
echo ""

# Step 2: Replace AetherMailer (with space)
echo "=== Step 2: Replacing AetherMailer ==="
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "AetherMailer" {} + | while read -r file; do
    echo "  Processing: $file"
    sed -i 's/AetherMailer/AetherMailer/g' "$file"
done

echo "Step 2 completed"
echo ""

# Step 3: Replace aether-mailer (case-insensitive)
echo "=== Step 3: Replacing aether-mailer ==="
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name="*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "aether-mailer" {} + | while read -r file; do
    echo "  Processing: $file"
    sed -i 's/aether-mailer/aether-mailer/gi' "$file"
done

echo "Step 3 completed"
echo ""

# Step 4: Replace Aether Mailer (with capital N)
echo "=== Step 4: Replacing Aether Mailer ==="
find . -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" -o -name "*.json" -o -name "*.md" -o -name "*.yaml" -o -name "*.yml" -o -name "*.txt" -o -name "*.html" -o -name "*.css" \) \
    ! -path "./node_modules/*" \
    ! -path "./.git/*" \
    ! -path "./.pnpm-store/*" \
    -exec grep -l "Aether Mailer" {} + | while read -r file; do
    echo "  Processing: $file"
    sed -i 's/Aether Mailer/AetherMailer/g' "$file"
done

echo "Step 4 completed"
echo ""

echo "All replacements completed!"
echo ""
echo "Files modified can be checked with: git status"
