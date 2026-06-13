const fs = require('fs');
const path = require('path');

// Get all component files
const getComponentFiles = (dir, fileList = []) => {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  files.forEach(file => {
    const filePath = path.join(dir, file.name);
    if (file.isDirectory()) {
      getComponentFiles(filePath, fileList);
    } else if (file.name.endsWith('.tsx') || file.name.endsWith('.ts')) {
      if (!file.name.endsWith('.spec.tsx') && !file.name.endsWith('.test.tsx')) {
        fileList.push(filePath);
      }
    }
  });
  return fileList;
};

// Get component name from file path
const getComponentName = (filePath) => {
  const baseName = path.basename(filePath, path.extname(filePath));
  return baseName;
};

// Extract exported names from a file
const getExports = (filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const exports = [];
    
    // Match export default
    if (/export\s+default\s+(?:function\s+)?(\w+)|export\s+default\s+\(/.test(content)) {
      const match = content.match(/export\s+default\s+(?:function\s+)?(\w+)/);
      if (match) exports.push(match[1]);
      else {
        const baseName = getComponentName(filePath);
        exports.push(baseName);
      }
    }
    
    // Match named exports
    const namedMatches = content.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g);
    for (const match of namedMatches) {
      exports.push(match[1]);
    }
    
    // Check for export from index files
    if (path.basename(filePath) === 'index.ts' || path.basename(filePath) === 'index.tsx') {
      const exportFromMatches = content.matchAll(/export\s+(?:\{[^}]*\}|\*)\s+from/g);
      for (const match of exportFromMatches) {
        const names = content.match(/export\s+\{([^}]+)\}/);
        if (names) {
          names[1].split(',').forEach(n => {
            exports.push(n.trim());
          });
        }
      }
    }
    
    return [...new Set(exports)];
  } catch (e) {
    return [];
  }
};

// Search for usage in a file
const searchUsageInFile = (filePath, searchTerm) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    // Avoid matching in the definition file itself
    if (path.basename(filePath) === path.basename(searchTerm)) return false;
    // Look for import or usage
    return new RegExp(`(import.*${searchTerm}|from.*['"]\..*${searchTerm}|<${searchTerm}\s|${searchTerm}\()`).test(content);
  } catch (e) {
    return false;
  }
};

// Main scan
const componentDir = path.join(__dirname, 'frontend/src/components');
const componentFiles = getComponentFiles(componentDir);
const allSourceFiles = getComponentFiles(path.join(__dirname, 'frontend/src')).concat(
  getComponentFiles(path.join(__dirname, 'backend/src'))
);

const results = {};

componentFiles.forEach(file => {
  const exports = getExports(file);
  const relativePath = path.relative(path.join(__dirname, 'frontend/src'), file).replace(/\/g, '/');
  
  exports.forEach(exp => {
    let importCount = 0;
    
    // Check if exported from index files
    if (path.basename(file) !== 'index.ts' && path.basename(file) !== 'index.tsx') {
      const dirName = path.dirname(file);
      const indexPath = path.join(dirName, 'index.ts');
      const indexPath2 = path.join(dirName, 'index.tsx');
      const indexExists = fs.existsSync(indexPath) || fs.existsSync(indexPath2);
      
      if (indexExists) {
        const indexContent = fs.readFileSync(fs.existsSync(indexPath) ? indexPath : indexPath2, 'utf-8');
        if (indexContent.includes(exp) || indexContent.includes(file.split('/').pop().split('.')[0])) {
          importCount += 1; // Count as used in index
        }
      }
    }
    
    allSourceFiles.forEach(sourceFile => {
      if (sourceFile !== file && searchUsageInFile(sourceFile, exp)) {
        importCount += 1;
      }
    });
    
    if (results[relativePath]) {
      results[relativePath][exp] = importCount;
    } else {
      results[relativePath] = { [exp]: importCount };
    }
  });
});

// Output results
Object.keys(results).sort().forEach(file => {
  Object.keys(results[file]).forEach(exp => {
    const count = results[file][exp];
    if (count === 0) {
      console.log(`UNUSED: ${file} - ${exp}`);
    }
  });
});

