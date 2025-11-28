# Documentation Index

This document provides a comprehensive index of all documentation in the Finance Management System (FMS).

## Quick Links

- [Main README](../README.md) - Project overview and quick start
- [Setup Guide](../SETUP.md) - Initial setup instructions
- [Quick Start](../QUICK_START.md) - Get started quickly
- [Run Services](../RUN_SERVICES.md) - How to run the services

## Core Documentation

### Architecture & Design
- [Architecture](./Architecture.md) - Overall system architecture and design patterns
- [Frontend Architecture](./Frontend-Architecture.md) - Frontend structure, state management, and component patterns

### Development
- [Development Guide](./Development-Guide.md) - Development workflow, coding standards, and best practices
- [Styling Guide](./Styling-Guide.md) - UI/UX styling conventions and guidelines

### Deployment & Testing
- [Deployment Guide](./Deployment-Guide.md) - Production deployment instructions and procedures
- [Testing Checklist](./Testing-Checklist.md) - Comprehensive testing guide and checklist

## Feature Documentation

### Admin & Management
- [Admin Setup Guide](./features/Admin-Setup-Guide.md) - Admin panel configuration and management
- [Subscription System](./features/Subscription-System.md) - Subscription and billing system

### AI & Automation
- [AI Chat & NLP](./features/Feature-2.1-Advanced-Chat-NLP-Implementation.md) - Natural language processing and chat implementation
- [Gemini Setup](./features/Gemini-Setup.md) - Google Gemini AI integration guide

### Document Processing
- [Document Processing Plan](./features/Document-Processing-Plan.md) - Document parsing and processing implementation
- [Bank Statement Password](./features/Bank-Statement-Password-Implementation.md) - Handling password-protected PDF bank statements

### Email Integration
- [Email Integration](./features/Email-Integration.md) - Email transaction extraction system
- [Email Integration Quick Start](./features/Email-Integration-Quick-Start.md) - Quick start for email integration
- [Email Integration Setup](./features/Email-Integration-Setup.md) - Detailed email integration setup

### Real-time Features
- [WebSocket Configuration](./features/WebSocket-Configuration.md) - Real-time notifications setup and configuration
- [WhatsApp Chat](./features/WhatsApp-Chat-Implementation.md) - WhatsApp integration implementation

### Other Features
- [Metadata & Account Matching](./features/Metadata-And-Account-Matching-Guide.md) - Smart account matching and metadata handling
- [Feature Flags](./features/Feature-Flags.md) - Feature flag system for gradual rollouts

## Module-Specific Documentation

### Backend Modules
Located in `backend/src/modules/[module-name]/README.md`:
- [Accounts Module](../backend/src/modules/accounts/README.md)
- [AI Module](../backend/src/modules/ai/README.md)
- [Auth Module](../backend/src/modules/auth/README.md)
- [Budgets Module](../backend/src/modules/budgets/README.md)
- [Email Module](../backend/src/modules/email/README.md)
- [Groups Module](../backend/src/modules/groups/README.md)
- [Transactions Module](../backend/src/modules/transactions/README.md)

### Frontend Components
Located in `frontend/src/[area]/README.md`:
- [Components](../frontend/src/components/README.md)
- [UI Components](../frontend/src/components/ui/DROPDOWN_MENU_README.md)
- [Dashboard](../frontend/src/features/dashboard/README.md)
- [Transactions](../frontend/src/features/transactions/README.md)
- [Hooks](../frontend/src/hooks/README.md)

## Documentation Organization

```
docs/
├── Documentation-Index.md (this file)
├── Architecture.md
├── Frontend-Architecture.md
├── Development-Guide.md
├── Deployment-Guide.md
├── Styling-Guide.md
├── Testing-Checklist.md
└── features/
    ├── Admin-Setup-Guide.md
    ├── Bank-Statement-Password-Implementation.md
    ├── Document-Processing-Plan.md
    ├── Email-Integration.md
    ├── Email-Integration-Quick-Start.md
    ├── Email-Integration-Setup.md
    ├── Feature-2.1-Advanced-Chat-NLP-Implementation.md
    ├── Feature-Flags.md
    ├── Gemini-Setup.md
    ├── Metadata-And-Account-Matching-Guide.md
    ├── Subscription-System.md
    ├── WebSocket-Configuration.md
    └── WhatsApp-Chat-Implementation.md
```

## Finding Documentation

### By Topic

**Getting Started:**
- New to the project? Start with [Main README](../README.md) and [Quick Start](../QUICK_START.md)
- Setting up locally? See [Setup Guide](../SETUP.md) and [Development Guide](./Development-Guide.md)

**Architecture & Design:**
- Backend architecture: [Architecture](./Architecture.md)
- Frontend patterns: [Frontend Architecture](./Frontend-Architecture.md)
- Styling: [Styling Guide](./Styling-Guide.md)

**Deploying:**
- Production deployment: [Deployment Guide](./Deployment-Guide.md)
- Testing before deploy: [Testing Checklist](./Testing-Checklist.md)

**Features:**
- AI features: See [Gemini Setup](./features/Gemini-Setup.md) and [AI Chat & NLP](./features/Feature-2.1-Advanced-Chat-NLP-Implementation.md)
- Email integration: See [Email Integration](./features/Email-Integration.md)
- Real-time features: See [WebSocket Configuration](./features/WebSocket-Configuration.md)
- Admin features: See [Admin Setup Guide](./features/Admin-Setup-Guide.md)

### By Role

**Developers:**
1. [Development Guide](./Development-Guide.md)
2. [Architecture](./Architecture.md)
3. [Frontend Architecture](./Frontend-Architecture.md)
4. [Styling Guide](./Styling-Guide.md)

**DevOps/SRE:**
1. [Deployment Guide](./Deployment-Guide.md)
2. [Setup Guide](../SETUP.md)
3. [Testing Checklist](./Testing-Checklist.md)

**Feature Teams:**
1. Check [features/](./features/) directory for specific feature docs
2. Review module-specific READMEs for implementation details

## Contributing to Documentation

When adding new documentation:
1. **Core docs** go in `docs/` directory
2. **Feature docs** go in `docs/features/` directory
3. **Module docs** go in the module's directory as `README.md`
4. Update this index file
5. Update the main [README](../README.md) if needed

## Recent Changes

**2025-11-29:**
- Reorganized all documentation into structured folders
- Moved 12 feature documents to `docs/features/`
- Removed 18 obsolete/completed documentation files
- Created this comprehensive documentation index
- Updated main README with new documentation links

---

**Last Updated:** 2025-11-29
