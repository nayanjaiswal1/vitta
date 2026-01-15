# Documentation Index

Welcome to the Finance Management System documentation! This index helps you navigate all available documentation.

## 📚 Quick Links

### Getting Started
- [Main README](../README.md) - Project overview and features
- [Quick Start Guide](../QUICK_START.md) - Get running in minutes
- [Setup Guide](../SETUP.md) - Detailed installation instructions
- [Running Services](../RUN_SERVICES.md) - How to run all services

### Development
- [Development Guide](./Development-Guide.md) - Development workflow and guidelines
- [Frontend Architecture](./Frontend-Architecture.md) - Frontend structure and patterns
- [Architecture Overview](./Architecture.md) - System architecture
- [Styling Guide](./Styling-Guide.md) - UI/UX styling conventions
- [Testing Checklist](./Testing-Checklist.md) - Testing requirements

### Deployment
- [Deployment Guide](./Deployment-Guide.md) - Production deployment instructions

### Features & Guides

#### Core Features
- [Subscription System](./features/Subscription-System.md) - Payment and subscription management
- [Feature Flags](./features/Feature-Flags.md) - Feature toggle system
- [Admin Setup](./features/Admin-Setup-Guide.md) - Administrator configuration

#### Email Integration
- [Email Integration](./features/Email-Integration.md) - Email sync overview
- [Email Quick Start](./features/Email-Integration-Quick-Start.md) - Quick setup
- [Email Setup Guide](./features/Email-Integration-Setup.md) - Detailed setup
- [Gmail Sync Setup](../backend/GMAIL_SYNC_SETUP.md) - Gmail-specific setup
- [Metadata & Account Matching](./features/Metadata-And-Account-Matching-Guide.md) - Transaction matching

#### AI Features
- [Gemini Setup](./features/Gemini-Setup.md) - Google Gemini AI integration

#### Real-time Features
- [WebSocket Configuration](./features/WebSocket-Configuration.md) - Real-time updates setup

### Backend Documentation

#### Core
- [Backend README](../backend/README.md) - Backend overview
- [Logging Guide](../backend/LOGGING.md) - Logging configuration

#### Module Documentation
- [Accounts Module](../backend/src/modules/accounts/README.md)
- [AI Module](../backend/src/modules/ai/README.md)
- [Auth Module](../backend/src/modules/auth/README.md)
- [Budgets Module](../backend/src/modules/budgets/README.md)
- [Email Module](../backend/src/modules/email/README.md)
- [Groups Module](../backend/src/modules/groups/README.md)
- [Transactions Module](../backend/src/modules/transactions/README.md)

### Frontend Documentation
- [Frontend README](../frontend/README.md) - Frontend overview
- [Components Guide](../frontend/src/components/README.md) - Component library
- [UI Components](../frontend/src/components/ui/DROPDOWN_MENU_README.md) - UI primitives
- [Dashboard](../frontend/src/features/dashboard/README.md) - Dashboard features
- [Transactions](../frontend/src/features/transactions/README.md) - Transaction management
- [Hooks Guide](../frontend/src/hooks/README.md) - Custom React hooks

### Claude Code Integration
- [Claude Rules]../.claude/rules.md) - Development rules and guidelines
- [Claude Agent Guide](../.claude/agent-guide.md) - AI agent development
- [Claude Prompts](../.claude/prompts.md) - Reusable prompt library

### Package Documentation
- [React Elegant Table](../react-elegant-table/README.md) - Custom table component
- [Changelog](../react-elegant-table/CHANGELOG.md) - Package changelog
- [Contributing](../react-elegant-table/CONTRIBUTING.md) - Contribution guide

## 📋 Documentation by Category

### 🎯 For New Developers
1. Start with [Main README](../README.md)
2. Follow [Quick Start Guide](../QUICK_START.md)
3. Read [Development Guide](./Development-Guide.md)
4. Review [Architecture Overview](./Architecture.md)
5. Check [Claude Rules](../.claude/rules.md) for best practices

### 🏗️ For Backend Developers
1. [Backend README](../backend/README.md)
2. [Development Guide](./Development-Guide.md) - Backend section
3. Module-specific READMEs in `backend/src/modules/`
4. [Logging Guide](../backend/LOGGING.md)
5. [Architecture Overview](./Architecture.md)

### 🎨 For Frontend Developers
1. [Frontend README](../frontend/README.md)
2. [Frontend Architecture](./Frontend-Architecture.md)
3. [Styling Guide](./Styling-Guide.md)
4. [Components Guide](../frontend/src/components/README.md)
5. Feature-specific READMEs in `frontend/src/features/`

### 🤖 For AI Integration
1. [Gemini Setup](./features/Gemini-Setup.md)
2. [AI Module](../backend/src/modules/ai/README.md)
3. [Claude Agent Guide](../.claude/agent-guide.md)
4. [Claude Prompts](../.claude/prompts.md)

### 🚀 For DevOps/Deployment
1. [Setup Guide](../SETUP.md)
2. [Running Services](../RUN_SERVICES.md)
3. [Deployment Guide](./Deployment-Guide.md)
4. [WebSocket Configuration](./features/WebSocket-Configuration.md)

### 🔧 For Feature Implementation
1. [Feature Flags](./features/Feature-Flags.md)
2. [Subscription System](./features/Subscription-System.md)
3. [Email Integration](./features/Email-Integration.md)
4. Module-specific documentation

## 🗂️ Documentation Structure

```
├── README.md                           # Main project overview
├── QUICK_START.md                      # Quick start guide
├── SETUP.md                            # Detailed setup
├── RUN_SERVICES.md                     # Running services
│
├── docs/                               # Main documentation
│   ├── README.md                       # This index
│   ├── Architecture.md                 # System architecture
│   ├── Development-Guide.md            # Development workflow
│   ├── Deployment-Guide.md             # Deployment instructions
│   ├── Frontend-Architecture.md        # Frontend structure
│   ├── Styling-Guide.md                # Styling conventions
│   ├── Testing-Checklist.md            # Testing requirements
│   │
│   └── features/                       # Feature documentation
│       ├── Admin-Setup-Guide.md
│       ├── Email-Integration.md
│       ├── Email-Integration-Quick-Start.md
│       ├── Email-Integration-Setup.md
│       ├── Feature-Flags.md
│       ├── Gemini-Setup.md
│       ├── Metadata-And-Account-Matching-Guide.md
│       ├── Subscription-System.md
│       └── WebSocket-Configuration.md
│
├── .claude/                            # Claude Code integration
│   ├── rules.md                        # Development rules
│   ├── agent-guide.md                  # Agent development
│   └── prompts.md                      # Prompt library
│
├── backend/                            # Backend documentation
│   ├── README.md                       # Backend overview
│   ├── GMAIL_SYNC_SETUP.md            # Gmail setup
│   ├── LOGGING.md                      # Logging guide
│   │
│   └── src/modules/                    # Module documentation
│       ├── accounts/README.md
│       ├── ai/README.md
│       ├── auth/README.md
│       ├── budgets/README.md
│       ├── email/README.md
│       ├── groups/README.md
│       └── transactions/README.md
│
├── frontend/                           # Frontend documentation
│   ├── README.md                       # Frontend overview
│   │
│   └── src/
│       ├── components/README.md        # Components guide
│       ├── components/ui/DROPDOWN_MENU_README.md
│       ├── features/dashboard/README.md
│       ├── features/transactions/README.md
│       └── hooks/README.md
│
└── react-elegant-table/               # Package documentation
    ├── README.md
    ├── CHANGELOG.md
    └── CONTRIBUTING.md
```

## 🔍 Finding Documentation

### By Topic

- **Setup & Installation**: Start with QUICK_START.md or SETUP.md
- **Development**: See Development-Guide.md
- **Architecture**: Check Architecture.md and Frontend-Architecture.md
- **Features**: Browse docs/features/ directory
- **API**: Check module READMEs in backend/src/modules/
- **Components**: See frontend/src/components/README.md
- **AI/Claude**: Review .claude/ directory

### By Role

- **Product Manager**: README.md, features/, Subscription-System.md
- **Backend Developer**: backend/, Development-Guide.md, Architecture.md
- **Frontend Developer**: frontend/, Frontend-Architecture.md, Styling-Guide.md
- **Full-Stack Developer**: All of the above
- **DevOps Engineer**: SETUP.md, Deployment-Guide.md, RUN_SERVICES.md
- **QA Engineer**: Testing-Checklist.md, module READMEs

## 📝 Documentation Standards

When creating or updating documentation:

1. **Use Clear Headings**: Start with # for main title, ## for sections
2. **Include Code Examples**: Show, don't just tell
3. **Add Links**: Reference related documentation
4. **Keep Updated**: Update docs when code changes
5. **Use Diagrams**: Visual aids help understanding
6. **Test Instructions**: Verify setup steps work
7. **Follow Template**: Match existing doc structure

## 🤝 Contributing to Documentation

See [Contributing Guide](../react-elegant-table/CONTRIBUTING.md) for:
- How to write documentation
- Documentation review process
- Style guidelines
- Markdown standards

## 📮 Need Help?

If you can't find what you're looking for:

1. Check this index first
2. Use GitHub search for keywords
3. Check module-specific READMEs
4. Create an issue if documentation is missing
5. Refer to [Claude Agent Guide](../.claude/agent-guide.md) for AI assistance

## 🔄 Recently Updated

- **2026-01-15**: Created comprehensive documentation index
- **2026-01-15**: Added Claude Code integration guides
- **2026-01-15**: Fixed all TypeScript errors (see COMPLETION_SUMMARY.md)

---

**Tip**: Bookmark this page for easy access to all documentation!
