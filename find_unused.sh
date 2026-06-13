#!/bin/bash

# Get all component files (excluding test/spec files and index files)
find frontend/src/components -type f \( -name "*.tsx" -o -name "*.ts" \) ! -name "*.spec.tsx" ! -name "*.test.tsx" ! -name "index.ts" ! -name "index.tsx" | while read file; do
  # Get component name
  basename="${file##*/}"
  compname="${basename%.*}"
  
  # Count occurrences of this component name being imported/used
  # Search across all source files except the component file itself
  import_count=$(grep -r "\b${compname}\b" frontend/src backend/src --include="*.tsx" --include="*.ts" 2>/dev/null | grep -v "^${file}:" | wc -l)
  
  # Very strict check - almost no mentions
  if [ "$import_count" -lt 2 ]; then
    echo "$file:$import_count"
  fi
done
