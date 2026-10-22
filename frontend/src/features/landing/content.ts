import {
  ArrowLeftRight,
  Bot,
  Download,
  FileUp,
  History,
  Landmark,
  ListChecks,
  Lock,
  Mail,
  Store,
  SunMoon,
  TrendingUp,
  Undo2,
} from 'lucide-react';

export const BRAND = 'FMS';

export const NAV_LINKS = [
  { href: '#import', label: 'Import' },
  { href: '#ai-edit', label: 'AI edit' },
  { href: '#people', label: 'People' },
  { href: '#connect', label: 'Connect' },
  { href: '#features', label: 'Features' },
  { href: '#faq', label: 'FAQ' },
] as const;

export const ROUTES = { login: '/login', register: '/register', demo: '/demo' } as const;

export const META = {
  title: 'FMS | Your bank statement, sorted',
  description:
    'Upload bank statements, receipts and spreadsheets. FMS matches them to your accounts, sorts categories with AI, and tracks shared costs.',
};

export const HERO = {
  title: 'Your bank statement,',
  accent: 'sorted.',
  pill: 'Statements, receipts, spreadsheets',
  sub: 'Drop in PDFs, receipts or spreadsheets. FMS reads them, matches them to your accounts and shows you what changes before anything is saved.',
  primary: 'Start free',
  secondary: 'Try the demo',
  note: 'Free to use. No card. Paid plans are not on sale yet.',
};

export const PROOF = [
  { n: 5, unit: 'file types', label: 'PDF, image, CSV, Excel, JSON' },
  { n: 4, unit: 'split methods', label: 'Equal, exact, percent, shares' },
  { n: 1, unit: 'click', label: 'Undo any batch change' },
  { n: 33, unit: 'tools', label: 'For Claude, over MCP' },
] as const;

export const HOW = {
  title: "Three steps. Then it's done.",
  steps: [
    {
      icon: Landmark,
      title: 'Add your accounts.',
      body: 'Bank, card, wallet, cash or investment, each with its own balance.',
    },
    {
      icon: FileUp,
      title: 'Drop in your files.',
      body: 'Statements, receipts or a sheet. Locked PDFs ask for the password.',
    },
    {
      icon: ListChecks,
      title: 'Review, then apply.',
      body: "See what matches, what differs and what's new. Tick what you want.",
    },
  ],
} as const;

export const SCENES = {
  import: {
    id: 'import',
    eyebrow: 'Import',
    title: 'Every line, matched.',
    body: "FMS compares your statement with what's already in the app. Matches are confirmed, gaps are filled, and the closing balance is set from the file.",
    facts: [
      'Duplicates across files are kept once',
      'Card payments become one transfer',
      'Every apply can be undone',
    ],
  },
  aiEdit: {
    id: 'ai-edit',
    eyebrow: 'AI edit',
    title: 'Ask for changes in plain words.',
    body: 'Type what you want, like "mark Swiggy as food". The AI proposes each change as old and new. You tick what to keep. When it isn\'t sure, it asks.',
    facts: [
      'Works on one row or hundreds',
      "Never rewrites your bank's own text",
      'Spots refunds, transfers and SIPs',
    ],
  },
  people: {
    id: 'people',
    eyebrow: 'People',
    title: 'Know who owes whom.',
    body: "Split a bill equally, by amount, by percent or by shares. Money you lend or repay is a settlement in that person's ledger, so the balance is always current.",
    facts: [
      'One ledger per person, plus groups',
      'Import your Splitwise groups',
      'A zero balance means settled',
    ],
  },
  month: {
    id: 'month',
    eyebrow: 'Your month',
    title: 'See where the salary went.',
    body: 'The dashboard follows your salary from the account it lands in to what you spent and what you invested. A monthly review scores your month and exports to PDF or Excel.',
    facts: [
      'Spending nets out refunds',
      'Investments stay out of spendable money',
      'Budgets, plus a payday planner',
    ],
  },
} as const;

export const CONNECT = {
  id: 'connect',
  eyebrow: 'Connect',
  title: 'Use your AI chat with FMS.',
  body: 'Link FMS to any AI app that supports MCP, then add and look up transactions by chatting.',
  windowTitle: 'Your AI chat',
  transcriptLabel: 'Sample chat with FMS connected',
  connectorKind: 'Connector',
  connected: 'FMS connected',
  userOne: 'Add this invoice: Reliance Digital, 3 items, 12,480 on HDFC card',
  userTwo: 'How much did I spend on food this month?',
  toolOne: { name: 'transaction_create', args: 'lineItems: 3' },
  toolTwo: { name: 'transaction_get_stats', args: 'range: this month' },
  toolRunning: 'Running',
  toolDone: 'Done',
  answerOne: 'Added 12,480 to HDFC card with 3 line items.',
  card: {
    merchant: 'Reliance Digital',
    amount: '12,480',
    category: 'Electronics',
    items: [
      { name: 'Monitor', amount: '7,990' },
      { name: 'Keyboard', amount: '2,990' },
      { name: 'Cables', amount: '1,500' },
    ],
  },
  answerTwo: 'You spent 8,240 on food this month.',
  weeks: [
    { label: 'W1', value: 1900 },
    { label: 'W2', value: 2300 },
    { label: 'W3', value: 1640 },
    { label: 'W4', value: 2400 },
  ],
  chartLabel: 'Food spending by week: 1,900, 2,300, 1,640 and 2,400',
  sample: 'Sample data',
  replay: 'Replay',
  replayLabel: 'Replay the chat demo',
  facts: [
    'Works over MCP',
    'Reads and writes your ledger',
    'Every change is logged and can be undone',
  ],
} as const;

export const BENTO = {
  title: 'And the rest.',
  sub: 'Small things that save time every month.',
  tiles: [
    {
      icon: Bot,
      title: 'Use it from Claude.',
      body: 'Connect Claude as a remote MCP connector to read, add and fix transactions by chat.',
      span: 'lg:col-span-2',
      tone: 'dark',
    },
    {
      icon: ArrowLeftRight,
      title: 'Transfers are one row.',
      body: "Paying your card from the bank moves money; it isn't spending.",
      span: 'lg:col-span-2',
    },
    {
      icon: Undo2,
      title: 'Refunds net out.',
      body: 'A refund lowers spending in the category it came from.',
    },
    {
      icon: TrendingUp,
      title: 'Investments and trading.',
      body: 'SIPs are transfers. Closed trades book only the net profit or loss.',
    },
    {
      icon: History,
      title: 'Undo any batch.',
      body: 'Every import and AI edit is saved and can be reverted.',
      span: 'lg:col-span-2',
      tone: 'accent',
    },
    {
      icon: Lock,
      title: 'Lock past months.',
      body: "Set a date and older rows can't be changed.",
    },
    {
      icon: Store,
      title: 'Merchant logos.',
      body: '"UPI/SWIGGY/…" becomes Swiggy, with its logo.',
    },
    {
      icon: Mail,
      title: 'Gmail import.',
      body: 'Pull transactions from receipts in your inbox.',
    },
    {
      icon: Download,
      title: 'Your data, your call.',
      body: 'Export everything or delete your account from Settings.',
    },
    {
      icon: SunMoon,
      title: 'Light and dark.',
      body: 'Follows your device, or pick one.',
      span: 'lg:col-span-2',
    },
  ],
} as const;

export const FAQ = [
  {
    q: 'Is it free?',
    a: 'Yes. Paid plans are not on sale yet, and signing up needs no card.',
  },
  {
    q: 'What files can it read?',
    a: 'PDF statements and invoices, receipt photos, CSV, Excel and JSON. Password-locked PDFs work too.',
  },
  {
    q: 'Do I have to connect my bank?',
    a: 'No. You upload statements yourself, so FMS never logs in to your bank.',
  },
  {
    q: 'What does the AI do?',
    a: 'It reads your files, suggests names and categories, and proposes edits you ask for. Nothing is saved until you apply it.',
  },
  {
    q: 'What if the AI gets it wrong?',
    a: 'Untick the change before applying, or undo the whole batch afterwards from its history.',
  },
  {
    q: 'Can I split costs with friends?',
    a: 'Yes. Use a group or a one-to-one ledger, split four ways, and record settlements. You can also import from Splitwise.',
  },
  {
    q: 'Can I use it from Claude?',
    a: 'Yes. FMS speaks MCP, so Claude can connect to your account as a remote connector.',
  },
  {
    q: 'Can I try it first?',
    a: 'Yes. The demo opens an account filled with sample data. No sign-up needed.',
  },
] as const;

export const FINAL = {
  title: "Bring last month's statement.",
  body: 'Sign up, drop in one PDF, and see your month in a few minutes.',
  note: 'Free to use. No card.',
};

export const FOOTER = {
  blurb: 'Track accounts, statements and shared costs in one place.',
  columns: [
    {
      heading: 'Product',
      links: [
        { href: '#import', label: 'Import' },
        { href: '#ai-edit', label: 'AI edit' },
        { href: '#people', label: 'People' },
        { href: '#connect', label: 'Connect' },
        { href: '#features', label: 'Features' },
      ],
    },
    {
      heading: 'Account',
      links: [
        { href: ROUTES.login, label: 'Sign in' },
        { href: ROUTES.register, label: 'Start free' },
        { href: ROUTES.demo, label: 'Demo' },
      ],
    },
    {
      heading: 'Help',
      links: [
        { href: '#how', label: 'How it works' },
        { href: '#faq', label: 'FAQ' },
      ],
    },
  ],
} as const;
