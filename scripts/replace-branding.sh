#!/bin/bash

# Script to replace aether-mailer, discord, and aether-mailer references with aether-mailer

set -euo pipefail

REPO_ROOT="/home/liam/Bureau/enterprise/aether-mailer"
cd "$REPO_ROOT"

# Files to exclude
exclude_patterns=(
    "./node_modules/*"
    "./.pnpm/*"
    "./.next/*"
    "./dist/*"
    "./.git/*"
    "*/.next/*"
    "*/dist/*"
    "*/node_modules/*"
)

# Build find command with exclusions
find_cmd="find . -type f \("
for pattern in "${exclude_patterns[@]}"; do
    find_cmd+=" !-path '$pattern'"
done
find_cmd+=" \)"

# Function to replace in files
replace_in_files() {
    local pattern="$1"
    local replacement="$2"
    
    echo "Replacing '$pattern' with '$replacement'..."
    
    # Find files containing the pattern
    files=$(eval "$find_cmd" -exec grep -l "$pattern" {} \; 2>/dev/null | grep -v ".sh$" || true)
    
    if [ -z "$files" ]; then
        echo "No files found with pattern: $pattern"
        return
    fi
    
    echo "Found $(echo "$files" | wc -l) files with pattern: $pattern"
    
    # Replace in each file
    while IFS= read -r file; do
        if [ -f "$file" ]; then
            # Use sed to replace, handling special characters
            sed -i "s|$pattern|$replacement|g" "$file"
            echo "  Replaced in: $file"
        fi
    done <<< "$files"
}

# Replace aether-mailer with aether-mailer
replace_in_files "aether-mailer" "aether-mailer"
replace_in_files "AETHER_MAILER" "AETHER_MAILER"
replace_in_files "aether-mailer" "aether-mailer"

# Replace aether-mailer with aether-mailer
replace_in_files "aether-mailer" "aether-mailer"
replace_in_files "Aether Mailer" "AetherMailer"
replace_in_files "AETHER_MAILER" "AETHER_MAILER"

# Replace discord references (but be careful with URLs)
# We'll handle URLs separately

# Replace discord webhook URLs with aether-mailer equivalents
replace_in_files "discord.gg/GUkDugVh34" "aether-mailer.com/community"
replace_in_files "discord.com/api/webhooks" "aether-mailer.com/api/webhooks"

# Replace discord notification type with aether-mailer
replace_in_files 'notificationType: z.literal("discord")' 'notificationType: z.literal("aether-mailer")'
replace_in_files 'type: z.literal("discord")' 'type: z.literal("aether-mailer")'

# Replace discord table references
replace_in_files 'discord: true,' 'aether-mailer: true,'
replace_in_files 'discordId' 'aether-mailerId'

# Replace package names
replace_in_files "@aether-mailer/server" "@aether-mailer/server"
replace_in_files "@aether-mailer/status" "@aether-mailer/status"

# Replace directory names in comments
replace_in_files "apps/astron" "apps/aether-mailer"

# Replace in Docker image names
replace_in_files "skygenesisenterprise/aether-mailer" "skygenesisenterprise/aether-mailer"

echo ""
echo "Replacement complete!"
echo "Please review the changes and test the application."
