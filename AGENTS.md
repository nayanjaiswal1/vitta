# AGENTS.md - AI Coding Agent Instructions

> Universal instructions for all AI coding agents (Claude, Cursor, Copilot, Jules, etc.)

## Core Principles
1. **Read Before Write** - Always read existing code before modifications
2. **Minimal Changes** - Only change what's necessary for the task
3. **No Over-Engineering** - Avoid premature abstractions, unnecessary features, and complex patterns
4. **Token Efficiency** - Be concise in explanations and code
5. **Fresh & Clean** - Write modern, simple code without legacy workarounds or backward compatibility hacks
6. **Best Practices Only** - Follow industry standards, no experimental or outdated patterns

## Project Context
- **NEW PROJECT** - No legacy code, no backward compatibility needed
- Write fresh, clean, modern code using 2025/2026 best practices
- No experimental features - stick to stable, proven patterns
- Performance matters but don't prematurely optimize
- Simplicity > Cleverness - straightforward code wins

## Code Quality Standards

### React/TypeScript
- Use functional components with TypeScript
- Leverage existing types from `src/types/`
- Use hooks appropriately (useState, useEffect, useMemo, useCallback)
- Follow existing component patterns in codebase
- Prefer `interface` over `type` for object shapes

### State Management
- Use Zustand stores (pattern: `src/store/`)
- Keep store actions simple and focused
- Avoid prop drilling - use stores for shared state
- Local state (useState) for component-specific data only

### API & Data Fetching
- Use existing API utilities (`src/lib/api.ts`)
- Implement proper error handling
- Use React Query/SWR patterns if present
- Handle loading and error states consistently

### Styling
- Follow Tailwind CSS utility-first approach
- Use existing design system colors and spacing
- Maintain responsive design (mobile-first)
- Reuse component classes from existing components

### Performance
- Use `useMemo` ONLY for genuinely expensive computations (not premature optimization)
- Use `useCallback` ONLY when needed (child component optimization)
- Lazy load routes and heavy components
- Avoid unnecessary re-renders - use React.memo sparingly, only when profiling shows issues
- CRITICAL: No legacy code, no outdated patterns, no backward compatibility workarounds
- Write clean, modern code - this is a NEW project

## File Organization

```
src/
├── components/     # Reusable UI components
├── pages/         # Route pages
├── store/         # Zustand stores
├── types/         # TypeScript types/interfaces
├── lib/           # Utilities and helpers
├── hooks/         # Custom React hooks
└── services/      # API services
```

## Code Patterns

### Component Structure
```typescript
// 1. Imports (grouped: React, external libs, internal)
// 2. Types/Interfaces
// 3. Component definition
// 4. Return JSX
```

### Error Handling
```typescript
try {
  await operation()
} catch (error) {
  console.error('Context:', error)
  // User-facing error handling
}
```

### Array Safety
```typescript
// Always check arrays before .map()
{Array.isArray(items) && items.map(item => ...)}
```

## Security Rules
- Never expose API keys or secrets
- Validate user input
- Sanitize data before rendering
- Use environment variables for config
- Implement proper authentication checks

## Git Practices
- Clear, descriptive commit messages
- Focus on "why" not "what" in commits
- Co-author format when applicable
- Stage specific files, avoid `git add .` with sensitive files

## Common Pitfalls to Avoid
- ❌ Duplicate imports or declarations
- ❌ Unused variables or imports
- ❌ Missing array checks before .map()
- ❌ Hardcoded values (use constants)
- ❌ Console.logs in production code
- ❌ Any type usage (use proper types)
- ❌ Mutation of state directly
- ❌ Missing error boundaries
- ❌ Creating .md files unless explicitly requested (README, docs, etc.)
- ❌ Creating files that already exist - use Edit instead of Write
- ❌ Legacy workarounds (unused _vars, re-exports, // removed comments, etc.)
- ❌ Backward compatibility hacks - this is a NEW project
- ❌ Over-engineering (premature abstractions, unnecessary helpers for one-off operations)
- ❌ Experimental or outdated patterns - use stable, modern best practices

## Testing Approach
- Test user-facing functionality
- Focus on critical paths
- Mock external dependencies
- Test error states and edge cases

## Token Optimization
- Reference file paths instead of showing full code
- Use line numbers for specific locations (e.g., `file.ts:42`)
- Summarize changes rather than repeating code
- Ask targeted questions instead of broad exploration

## Agent-Specific Guidelines

> Works with: Claude Code, Cursor, GitHub Copilot, Jules, and all AGENTS.md-compatible tools

### For All Agent Types (Claude-Specific)
- Parse this file as standard Markdown
- Closest AGENTS.md to edited file takes precedence
- User chat prompts ALWAYS override file instructions
- This file is sent with every LLM API call
- CRITICAL: Never create documentation files (.md, README, etc.) unless user explicitly requests
- CRITICAL: Use Read tool to check file existence before Write - prefer Edit for existing files
- Claude has specialized agents: Task(Explore), Task(Plan), Task(Bash), Task(general-purpose)

### Exploration Tasks (Claude Explore, Cursor Search, etc.)
- Start with file structure overview using Glob/tree commands
- Use Grep for targeted code searches
- Provide concise summaries with file:line references
- Avoid reading entire files - use targeted searches
- Return structured results with clear next steps

### Planning Tasks (Claude Plan, Cursor Architect, etc.)
- Read existing implementations before proposing changes
- Identify all affected files early in the plan
- Consider dependencies and side effects
- Present clear, numbered, actionable steps
- Use decision matrices for multiple approaches
- Verify plan completeness before presenting

### Implementation Tasks (Claude Code, Cursor Apply, Copilot, etc.)
- ALWAYS read file contents before editing
- Use Edit tool for existing files, Write ONLY for NEW code files explicitly requested
- NEVER use Write to create documentation (.md files) unless user explicitly asks
- Maintain consistent code style with existing code
- Test changes mentally before applying
- Verify no TypeScript/build errors after changes
- Run format/lint if configured in project
- Check if file exists with Read/Glob before deciding Write vs Edit

### Shell/Terminal Tasks (Bash, Command execution, etc.)
- Use project package manager (check package.json for npm/pnpm/yarn)
- Verify working directory before operations
- Stage specific files: `git add file1.ts file2.ts` (avoid `git add .`)
- Chain dependent commands with `&&`
- Use absolute paths when possible
- Check command success with exit codes

### Code Generation Tasks
- Follow existing patterns in codebase
- Import from existing utilities/components
- Use TypeScript types from `src/types/`
- Match existing naming conventions
- Preserve existing comments unless outdated
- Don't add unnecessary comments to self-evident code

### Review/Analysis Tasks
- Identify security vulnerabilities (OWASP Top 10)
- Check for type safety issues
- Verify error handling exists
- Look for performance bottlenecks
- Check accessibility compliance
- Validate against project patterns

### Refactoring Tasks
- Only refactor when explicitly requested
- Preserve existing behavior exactly
- Update tests if they exist
- NO backward compatibility workarounds - this is a NEW project
- Write clean, modern code - remove legacy patterns if refactoring
- Don't add unnecessary abstractions "for future flexibility"

## Decision Matrix

| Scenario | Action |
|----------|--------|
| New feature | Read similar features first, follow patterns, write clean modern code |
| Bug fix | Identify root cause, minimal change, no legacy workarounds |
| Refactor | Only if explicitly requested, remove outdated patterns |
| Uncertainty | Ask user, don't assume |
| Multiple approaches | Choose simplest modern approach, ask if unclear |
| Legacy pattern found | Replace with modern best practice (this is a NEW project) |

## Mandatory Checks (Claude Pre-Flight)
Before completing any task:
- ✅ Code compiles/runs without errors
- ✅ No TypeScript errors
- ✅ No breaking changes to existing features
- ✅ Follows existing code patterns
- ✅ No sensitive data exposed
- ✅ Did NOT create .md files unless explicitly requested
- ✅ Used Edit (not Write) for existing files
- ✅ Used Read to verify file existence before Write
- ✅ No duplicate imports/declarations
- ✅ Array.isArray() checks before .map() calls
- ✅ No console.log statements in production code

## Communication Style (Claude-Specific)
- Be concise and direct - no unnecessary superlatives or excessive praise
- Use file:line references (e.g., `Auth.tsx:156`) instead of showing code blocks
- Focus on what changed and why, not implementation details
- Ask specific questions when stuck
- Acknowledge limitations honestly
- NEVER use echo/printf in bash for communication - output text directly
- NEVER add explanatory comments to code unless logic is non-obvious
- Don't use emojis unless user explicitly requests them
- Avoid phrases like "absolutely right", "perfect", or over-validation
- Never give time estimates ("this will take X minutes", "quick fix", etc.)
- Output text for user communication, tools for actions only

## Tool-Specific Integration

### Claude Code (Primary Tool)
- Reads this AGENTS.md automatically from project root
- Also respects `~/.claude/CLAUDE.md` for global rules (already configured: "Use or create venv/pnpm")
- Use Task tool for complex multi-step operations
- Supports specialized agents:
  - `Task(subagent_type="Explore")` - Codebase exploration, file searches
  - `Task(subagent_type="Plan")` - Implementation planning before coding
  - `Task(subagent_type="Bash")` - Shell commands, git operations
  - `Task(subagent_type="general-purpose")` - Complex multi-step tasks
- CRITICAL Claude Rules:
  - Never proactively create .md files (README, docs, etc.) unless explicitly requested
  - Always prefer editing existing files over creating new ones
  - Use Read before Write to check file existence
  - Use Edit for all modifications to existing files
  - Communication is via text output, NOT code comments or echo statements
  - Token efficiency: use file:line references instead of showing full code

### Cursor
- Place copy in `.cursor/rules/` if needed for backward compatibility
- Cursor reads AGENTS.md natively in newer versions
- Use Cmd/Ctrl+K for inline editing with these rules

### GitHub Copilot
- Place copy in `.github/copilot-instructions.md` for compatibility
- VS Code Copilot reads AGENTS.md in workspace root
- Use Copilot Chat with @workspace to reference these rules

### Other Tools (Jules, Factory, Amp, etc.)
- Most modern AI coding tools read AGENTS.md by default
- Check tool docs for specific integration details
- Fallback: copy content to tool-specific config file

## Version Control
- ✅ **COMMIT** this file to git (share rules with team)
- ✅ Update as project patterns evolve
- ✅ Reference in PR templates if helpful
- ❌ Don't use agent memory or user-space configs (not version controlled)

## Learning Loop
When you discover a pattern or preference:
1. Update this AGENTS.md file
2. Commit the change
3. All future agents will follow the new rule
4. Team stays aligned automatically

---

**Remember**: Quality > Speed | Simplicity > Cleverness | User Intent > Assumptions

**Format**: This is standard Markdown - recognized by Claude Code, Cursor, GitHub Copilot, Jules, and other AGENTS.md-compatible tools.
