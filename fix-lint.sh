#!/bin/bash

# Fix all frontend lint issues related to Tailwind colors and design system violations

echo "Fixing frontend lint issues..."

# Change to frontend directory
cd frontend || exit 1

# Fix all Tailwind color scales - replace with semantic tokens
# Blue colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-blue-[0-9]\+/text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-blue-[0-9]\+/bg-primary\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/border-blue-[0-9]\+/border-primary\/20/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/ring-blue-[0-9]\+/ring-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/focus:ring-blue-[0-9]\+/focus:ring-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/divide-blue-[0-9]\+/divide-primary\/20/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:text-blue-[0-9]\+/hover:text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:bg-blue-[0-9]\+/hover:bg-primary\/10/g' {} \;

# Green colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-green-[0-9]\+/text-success/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-green-[0-9]\+/bg-success\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/border-green-[0-9]\+/border-success\/20/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:text-green-[0-9]\+/hover:text-success/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:bg-green-[0-9]\+/hover:bg-success\/10/g' {} \;

# Red colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-red-[0-9]\+/text-danger/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-red-[0-9]\+/bg-danger\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/border-red-[0-9]\+/border-danger\/20/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:text-red-[0-9]\+/hover:text-danger/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:bg-red-[0-9]\+/hover:bg-danger\/10/g' {} \;

# Yellow/Orange colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-yellow-[0-9]\+/text-warning/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-orange-[0-9]\+/text-warning/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-yellow-[0-9]\+/bg-warning\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-orange-[0-9]\+/bg-warning\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/border-yellow-[0-9]\+/border-warning\/20/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/border-orange-[0-9]\+/border-warning\/20/g' {} \;

# Gray colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-gray-[0-9]\+/text-muted/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-gray-[0-9]\+/bg-muted\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/border-gray-[0-9]\+/border-border/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:text-gray-[0-9]\+/hover:text-muted/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/hover:bg-gray-[0-9]\+/hover:bg-muted\/10/g' {} \;

# Purple/Indigo colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-purple-[0-9]\+/text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-purple-[0-9]\+/bg-primary\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-indigo-[0-9]\+/text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-indigo-[0-9]\+/bg-primary\/10/g' {} \;

# Pink colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-pink-[0-9]\+/text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-pink-[0-9]\+/bg-primary\/10/g' {} \;

# Teal/Cyan colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-teal-[0-9]\+/text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-teal-[0-9]\+/bg-primary\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-cyan-[0-9]\+/text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-cyan-[0-9]\+/bg-primary\/10/g' {} \;

# Emerald colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-emerald-[0-9]\+/text-success/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-emerald-[0-9]\+/bg-success\/10/g' {} \;

# Rose/Fuchsia colors
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-rose-[0-9]\+/text-danger/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-rose-[0-9]\+/bg-danger\/10/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/text-fuchsia-[0-9]\+/text-primary/g' {} \;
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/bg-fuchsia-[0-9]\+/bg-primary\/10/g' {} \;

# Remove all dark: variants
find src -type f \( -name "*.ts" -o -name "*.tsx" \) -exec sed -i 's/dark://g' {} \;

# Run auto-fix for remaining lint issues
npm run lint -- --fix

echo "Done! Running final lint check..."
npm run lint 2>&1 | tail -10
