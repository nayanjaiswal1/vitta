# Design System Implementation Checklist

## 📋 Complete Setup Guide

Follow this checklist to fully implement the design system in your FMS application.

---

## Phase 1: Installation & Configuration

### 1.1 Install Dependencies

```bash
cd frontend
npm install class-variance-authority clsx tailwind-merge
```

**Verify installation:**
```bash
npm list class-variance-authority clsx tailwind-merge
```

**Expected output:**
```
├── class-variance-authority@^0.7.0
├── clsx@^2.1.0
└── tailwind-merge@^2.2.0
```

- [ ] Dependencies installed
- [ ] No version conflicts
- [ ] `package.json` updated

---

### 1.2 Update Tailwind Configuration

**Backup existing config:**
```bash
mv tailwind.config.js tailwind.config.old.js
```

**Activate new config:**
```bash
mv tailwind.config.design-system.js tailwind.config.js
```

**Verify:**
- [ ] New config file active
- [ ] Old config backed up
- [ ] Tailwind compiles without errors

**Test compilation:**
```bash
npm run dev
# Should start without Tailwind errors
```

---

### 1.3 Integrate ThemeProvider

**File**: `frontend/src/App.tsx`

**Find:**
```tsx
import { ThemeProvider } from '@/contexts/ThemeContext';
```

**Replace with:**
```tsx
import { ThemeProvider } from '@/design-system';
```

**Wrap your app:**
```tsx
function App() {
  return (
    <ThemeProvider defaultTheme="system">
      {/* Your existing app content */}
    </ThemeProvider>
  );
}
```

**Checklist:**
- [ ] Old ThemeProvider import removed
- [ ] New ThemeProvider from design system
- [ ] App wrapped with ThemeProvider
- [ ] Default theme set to "system"
- [ ] App renders without errors

---

## Phase 2: Linting & Automation

### 2.1 Set Up ESLint Rules

**Activate ESLint config:**
```bash
mv .eslintrc.json .eslintrc.old.json
mv .eslintrc.design-system.json .eslintrc.json
```

**Test ESLint:**
```bash
npm run lint
```

**Expected**: Warnings about existing violations (that's good!)

- [ ] ESLint config activated
- [ ] Old config backed up
- [ ] Linting runs successfully
- [ ] Violations detected (expected)

---

### 2.2 Set Up Stylelint Rules (Optional)

**If you use Stylelint:**

```bash
npm install --save-dev stylelint stylelint-config-standard
mv .stylelintrc.design-system.json .stylelintrc.json
```

**Test:**
```bash
npx stylelint "src/**/*.css"
```

- [ ] Stylelint installed (if needed)
- [ ] Config activated
- [ ] CSS linting works

---

### 2.3 Set Up Pre-commit Hook

**Install hook:**
```bash
cp .pre-commit-design-system.sh .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

**Test hook:**
```bash
# Make a test change with violation
echo '<div className="bg-blue-500">Test</div>' > test.tsx
git add test.tsx
git commit -m "test"
# Should FAIL with violation message
git reset HEAD test.tsx
rm test.tsx
```

- [ ] Hook installed
- [ ] Hook executable
- [ ] Hook catches violations
- [ ] Test file cleaned up

---

## Phase 3: Showcase Page

### 3.1 Create Showcase Route

**File**: `frontend/src/pages/DesignSystemPage.tsx`

```tsx
import { DesignSystemShowcase } from '@/design-system/examples/ShowcasePage';

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
```

- [ ] Page file created
- [ ] Import path correct

---

### 3.2 Add to Router

**File**: Update your router (e.g., `App.tsx`)

```tsx
import DesignSystemPage from './pages/DesignSystemPage';

// In your Routes
<Route path="/design-system" element={<DesignSystemPage />} />
```

- [ ] Route added
- [ ] No TypeScript errors

---

### 3.3 Test Showcase

**Start dev server:**
```bash
npm run dev
```

**Visit:**
```
http://localhost:5173/design-system
```

**Verify:**
- [ ] Page loads without errors
- [ ] All components visible
- [ ] Theme toggle works
- [ ] Light theme displays correctly
- [ ] Dark theme displays correctly
- [ ] Form components interactive
- [ ] All colors are semantic (not hardcoded)

---

## Phase 4: Component Migration

### 4.1 Identify Components to Migrate

**Find old UI components:**
```bash
find src/components/ui -name "*.tsx" | head -10
```

**Common components:**
- [ ] Button
- [ ] Card
- [ ] Input
- [ ] Select
- [ ] Badge
- [ ] Alert

---

### 4.2 Migrate One Component (Pilot)

**Example: Migrate Button**

**Step 1**: Find usage
```bash
grep -r "from '@/components/ui/button'" src/
```

**Step 2**: Update ONE file
```tsx
// Before
import { Button } from '@/components/ui/button';

// After
import { Button } from '@/design-system';
```

**Step 3**: Test the file
- [ ] Component renders
- [ ] All variants work
- [ ] No visual regressions
- [ ] TypeScript compiles
- [ ] Works in both themes

**Step 4**: Document issues
- [ ] Note any breaking changes
- [ ] Document required updates
- [ ] Share with team

---

### 4.3 Gradual Migration Plan

**Create migration spreadsheet:**

| Component | Files Using | Priority | Status | Migrated By |
|-----------|-------------|----------|--------|-------------|
| Button    | 45          | High     | ✓ Done | John        |
| Card      | 32          | High     | In Progress | Jane |
| Input     | 28          | Medium   | Not Started | - |

- [ ] Migration tracker created
- [ ] Priorities assigned
- [ ] Team members assigned
- [ ] Timeline established

---

## Phase 5: Verification

### 5.1 Visual Regression Testing

**Manual testing checklist:**

**Light Theme:**
- [ ] All pages load correctly
- [ ] Colors are appropriate
- [ ] Text is readable
- [ ] Borders visible
- [ ] Shadows visible
- [ ] Hover states work
- [ ] Focus indicators visible

**Dark Theme:**
- [ ] All pages load correctly
- [ ] Colors are appropriate
- [ ] Text is readable
- [ ] Borders visible
- [ ] Shadows visible
- [ ] Hover states work
- [ ] Focus indicators visible

**System Theme:**
- [ ] Respects OS preference
- [ ] Updates when OS changes

---

### 5.2 Accessibility Audit

**Use browser DevTools:**

- [ ] Color contrast ratios meet WCAG AA
- [ ] Focus indicators visible
- [ ] Keyboard navigation works
- [ ] Screen reader compatible
- [ ] No accessibility warnings

**Tools:**
- Chrome DevTools Lighthouse
- axe DevTools
- WAVE browser extension

---

### 5.3 Performance Check

**Before design system:**
```bash
npm run build
# Note bundle size
```

**After design system:**
```bash
npm run build
# Compare bundle size
```

- [ ] Bundle size documented
- [ ] No significant increase
- [ ] Tree-shaking working
- [ ] No duplicate dependencies

---

## Phase 6: Team Onboarding

### 6.1 Documentation Review

**Share with team:**
- [ ] `frontend/src/design-system/README.md`
- [ ] `frontend/src/design-system/VALIDATION.md`
- [ ] `frontend/src/design-system/examples/ButtonMigration.md`
- [ ] `frontend/DESIGN_SYSTEM_IMPLEMENTATION_CHECKLIST.md` (this file)

---

### 6.2 Team Training

**Schedule training session:**

**Agenda:**
1. Why design system? (consistency, scalability)
2. Core principles (token-first, zero-conditional)
3. Component tour (showcase page)
4. How to use components
5. Migration workflow
6. Code review checklist
7. Q&A

**Materials:**
- [ ] Training slides prepared
- [ ] Showcase page demo ready
- [ ] Migration examples ready
- [ ] Q&A document started

**After training:**
- [ ] All team members trained
- [ ] Questions documented
- [ ] Feedback collected

---

### 6.3 Establish Review Process

**PR Review Checklist:**

Create `.github/pull_request_template.md`:

```markdown
## Design System Compliance

- [ ] No hardcoded colors
- [ ] No `dark:` variants
- [ ] No inline styles
- [ ] Uses design system components
- [ ] Works in both themes
- [ ] TypeScript compiles
- [ ] ESLint passes
```

- [ ] PR template created
- [ ] Team knows review process
- [ ] First PR reviewed successfully

---

## Phase 7: Ongoing Maintenance

### 7.1 Monitor Violations

**Weekly check:**
```bash
npm run lint | grep "Design System Violation"
```

- [ ] Weekly linting scheduled
- [ ] Violations tracked
- [ ] Trend monitored

---

### 7.2 Update Design System

**When to update tokens:**
- Brand colors change
- New semantic state needed
- Spacing adjustments
- Typography updates

**Process:**
1. Update token files
2. Test showcase page
3. Visual regression test
4. Update documentation
5. Notify team
6. Deploy

- [ ] Update process documented
- [ ] Team knows how to request changes

---

### 7.3 Expand Component Library

**Add new components as needed:**

**Example: Modal component**

1. Create `frontend/src/design-system/components/Modal/`
2. Build using variant API
3. Add to showcase page
4. Write migration guide
5. Export from `components/index.ts`
6. Document usage

- [ ] Process for new components defined
- [ ] First new component added successfully

---

## Final Verification

### ✅ Complete Checklist

**Phase 1: Installation**
- [ ] Dependencies installed
- [ ] Tailwind config updated
- [ ] ThemeProvider integrated
- [ ] App runs without errors

**Phase 2: Linting**
- [ ] ESLint configured
- [ ] Pre-commit hook installed
- [ ] Violations detected

**Phase 3: Showcase**
- [ ] Showcase page created
- [ ] Route added
- [ ] Page accessible
- [ ] All components working

**Phase 4: Migration**
- [ ] Pilot component migrated
- [ ] Migration plan created
- [ ] Team assigned tasks

**Phase 5: Verification**
- [ ] Visual regression tested
- [ ] Accessibility audited
- [ ] Performance checked

**Phase 6: Team**
- [ ] Documentation shared
- [ ] Team trained
- [ ] Review process established

**Phase 7: Maintenance**
- [ ] Monitoring set up
- [ ] Update process defined
- [ ] Expansion plan ready

---

## Success Criteria

### You've successfully implemented the design system when:

1. ✅ All new components use design system
2. ✅ No new hardcoded colors added
3. ✅ Theme switching works everywhere
4. ✅ ESLint catches violations
5. ✅ Team follows guidelines
6. ✅ Documentation is clear
7. ✅ Adding themes requires no component changes
8. ✅ Visual consistency across app

---

## Troubleshooting

### Common Issues

**1. "Cannot find module '@/design-system'"**

**Solution**: Add path alias to `tsconfig.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

**2. "Tailwind classes not applying"**

**Solution**:
- Clear `.next` or `dist` folder
- Restart dev server
- Check Tailwind config content paths
- Verify design system files are in `src/`

**3. "Theme toggle doesn't work"**

**Solution**:
- Verify ThemeProvider wraps app
- Check CSS variables in DevTools
- Ensure no conflicting ThemeProvider
- Clear browser cache

**4. "ESLint reports false positives"**

**Solution**:
- Add specific file to ESLint ignore
- Adjust rule severity
- Document exception in PR

---

## Support

### Need Help?

**Resources:**
- Design system README
- Showcase page examples
- Migration guide
- Team chat/channel

**Contact:**
- Design system owner: [Name]
- Frontend lead: [Name]

---

## Next Steps After Implementation

1. **Expand component library** - Add more components as needed
2. **Visual regression testing** - Set up automated screenshot testing
3. **Brand themes** - Create brand-specific theme variants
4. **Documentation site** - Build Storybook or similar
5. **Design tool integration** - Sync tokens with Figma/Sketch
6. **Performance optimization** - Tree-shake unused components

---

**Last Updated**: 2026-01-30
**Version**: 1.0.0
**Status**: ✅ Ready for Implementation
