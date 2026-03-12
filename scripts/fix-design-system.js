const fs = require('fs');
const path = require('path');

const tailwindColorMap = {
  'bg-blue-50': 'bg-primary/5',
  'bg-blue-100': 'bg-primary/10',
  'bg-blue-200': 'bg-primary/20',
  'bg-blue-300': 'bg-primary/30',
  'bg-blue-400': 'bg-primary/40',
  'bg-blue-500': 'bg-primary',
  'bg-blue-600': 'bg-primary/90',
  'bg-blue-700': 'bg-primary-dark',
  'bg-blue-800': 'bg-primary-dark',
  'bg-blue-900': 'bg-primary-dark',
  'bg-blue-950': 'bg-primary-dark',
  'text-blue-50': 'text-primary/5',
  'text-blue-100': 'text-primary/10',
  'text-blue-200': 'text-primary/20',
  'text-blue-300': 'text-primary/30',
  'text-blue-400': 'text-primary/40',
  'text-blue-500': 'text-primary',
  'text-blue-600': 'text-primary-dark',
  'text-blue-700': 'text-primary-dark',
  'text-blue-800': 'text-primary-dark',
  'text-blue-900': 'text-primary-dark',
  'text-blue-950': 'text-primary-dark',
  'bg-red-50': 'bg-destructive/5',
  'bg-red-100': 'bg-destructive/10',
  'bg-red-200': 'bg-destructive/20',
  'bg-red-300': 'bg-destructive/30',
  'bg-red-400': 'bg-destructive/40',
  'bg-red-500': 'bg-destructive',
  'bg-red-600': 'bg-destructive/90',
  'bg-red-700': 'bg-destructive-dark',
  'bg-red-800': 'bg-destructive-dark',
  'text-red-50': 'text-destructive/5',
  'text-red-100': 'text-destructive/10',
  'text-red-200': 'text-destructive/20',
  'text-red-300': 'text-destructive/30',
  'text-red-400': 'text-destructive/40',
  'text-red-500': 'text-destructive',
  'text-red-600': 'text-destructive-dark',
  'text-red-700': 'text-destructive-dark',
  'bg-green-50': 'bg-success/5',
  'bg-green-100': 'bg-success/10',
  'bg-green-500': 'bg-success',
  'text-green-500': 'text-success',
  'text-green-600': 'text-success-dark',
  'bg-yellow-50': 'bg-warning/5',
  'bg-yellow-100': 'bg-warning/10',
  'bg-yellow-500': 'bg-warning',
  'text-yellow-500': 'text-warning',
  'text-yellow-600': 'text-warning-dark',
  'bg-purple-500': 'bg-accent',
  'text-purple-500': 'text-accent',
  'bg-pink-500': 'bg-accent',
  'text-pink-500': 'text-accent',
  'bg-gray-50': 'bg-muted/5',
  'bg-gray-100': 'bg-muted/10',
  'bg-gray-200': 'bg-muted/20',
  'bg-gray-300': 'bg-muted/30',
  'bg-gray-400': 'bg-muted/40',
  'bg-gray-500': 'bg-muted',
  'bg-gray-600': 'bg-muted/90',
  'bg-gray-700': 'bg-muted-dark',
  'bg-gray-800': 'bg-muted-dark',
  'bg-gray-900': 'bg-muted-dark',
  'bg-gray-950': 'bg-muted-dark',
  'text-gray-50': 'text-muted/5',
  'text-gray-100': 'text-muted/10',
  'text-gray-200': 'text-muted/20',
  'text-gray-300': 'text-muted/30',
  'text-gray-400': 'text-muted/40',
  'text-gray-500': 'text-muted',
  'text-gray-600': 'text-muted-dark',
  'text-gray-700': 'text-muted-dark',
  'text-gray-800': 'text-muted-dark',
  'text-gray-900': 'text-muted-dark',
  'bg-slate-50': 'bg-muted/5',
  'bg-slate-100': 'bg-muted/10',
  'bg-slate-200': 'bg-muted/20',
  'bg-slate-300': 'bg-muted/30',
  'bg-slate-400': 'bg-muted/40',
  'bg-slate-500': 'bg-muted',
  'bg-slate-600': 'bg-muted/90',
  'bg-slate-700': 'bg-muted-dark',
  'bg-slate-800': 'bg-muted-dark',
  'text-slate-500': 'text-muted',
  'text-slate-600': 'text-muted-dark',
  'text-slate-700': 'text-muted-dark',
};

const importMap = {
  '@/components/ui/button': '@/design-system/Button',
  '@/components/ui/card': '@/design-system/Card',
  '@/components/ui/dialog': '@/design-system/Dialog',
  '@/components/ui/dropdown-menu': '@/design-system/DropdownMenu',
  '@/components/ui/popover': '@/design-system/Popover',
  '@/components/ui/tooltip': '@/design-system/Tooltip',
  '@/components/ui/badge': '@/design-system/Badge',
  '@/components/ui/alert': '@/design-system/Alert',
  '@/components/ui/input': '@/design-system/Input',
  '@/components/ui/label': '@/design-system/Label',
  '@/components/ui/checkbox': '@/design-system/Checkbox',
  '@/components/ui/radio-group': '@/design-system/RadioGroup',
  '@/components/ui/progress': '@/design-system/Progress',
  '@/components/ui/select': '@/design-system/Select',
  '@/components/ui/Modal': '@/design-system/Modal',
  '@/components/ui/ElegantTable': '@/design-system/ElegantTable',
  '@/components/ui/tabs': '@/design-system/Tabs',
  '@/components/ui/scroll-area': '@/design-system/ScrollArea',
  '@/components/ui/table': '@/design-system/Table',
  '@/components/ui/LoadingSpinner': '@/design-system/LoadingSpinner',
  '@/components/ui/form': '@/design-system/Form',
  '@/components/ui/textarea': '@/design-system/Textarea',
  '@/components/ui/switch': '@/design-system/Switch',
  '@/components/ui/separator': '@/design-system/Separator',
  '@/components/ui/skeleton': '@/design-system/Skeleton',
  '@/components/ui/avatar': '@/design-system/Avatar',
  '@/components/ui/sonner': '@/design-system/Toaster',
  '@/components/ui/resizable': '@/design-system/Resizable',
  '@/components/ui/alert-dialog': '@/design-system/AlertDialog',
  '@/components/ui/PageHeader': '@/components/ui/PageHeader',
  '@/components/ui/PageTitle': '@/components/ui/PageTitle',
  '@/components/ui/ConfirmDialog': '@/components/ui/ConfirmDialog',
  '@/components/ui/StatusBar': '@/components/ui/StatusBar',
  '@/components/ui/DynamicIcon': '@/components/ui/DynamicIcon',
  '@/components/ui/calendar': '@/components/ui/calendar',
};

const ignoredDirs = ['node_modules', 'dist', '.git', 'design-system'];

function walkDir(dir, callback) {
  if (ignoredDirs.some((d) => dir.includes(d))) return;
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, callback);
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      callback(fullPath);
    }
  });
}

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  Object.entries(tailwindColorMap).forEach(([old, neu]) => {
    content = content.replace(new RegExp(`\\b${old}\\b`, 'g'), neu);
  });

  Object.entries(importMap).forEach(([old, neu]) => {
    const regex = new RegExp(`['"]${old}['"]`, 'g');
    content = content.replace(regex, `'${neu}'`);
  });

  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log(`Fixed: ${filePath}`);
  }
}

const srcDir = 'C:\\Users\\nayan\\OneDrive\\Desktop\\project\\ai-based-fms\\frontend\\src';
walkDir(srcDir, fixFile);
console.log('Done!');
