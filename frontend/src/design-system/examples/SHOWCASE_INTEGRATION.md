# Design System Showcase Integration Guide

## Adding the Showcase Page to Your App

### Option 1: Standalone Route (Recommended for Development)

Add the showcase page as a dedicated route for design system development and testing.

#### 1. Create Route File

**File**: `frontend/src/pages/DesignSystemPage.tsx`

```tsx
import { DesignSystemShowcase } from '@/design-system/examples/ShowcasePage';

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
```

#### 2. Add to Router

**File**: Update your router configuration (e.g., `App.tsx` or router file)

```tsx
import { Routes, Route } from 'react-router-dom';
import DesignSystemPage from './pages/DesignSystemPage';

function App() {
  return (
    <Routes>
      {/* ... existing routes ... */}

      {/* Design System Showcase - Development Only */}
      <Route path="/design-system" element={<DesignSystemPage />} />
    </Routes>
  );
}
```

#### 3. Access the Page

Navigate to: `http://localhost:5173/design-system`

---

### Option 2: Admin Section

Add the showcase to the admin area for team reference.

#### Add to Admin Menu

**File**: `frontend/src/features/admin/components/AdminNav.tsx` (or similar)

```tsx
<nav>
  <Link to="/admin/jobs">Jobs</Link>
  <Link to="/admin/users">Users</Link>
  <Link to="/admin/design-system">Design System</Link> {/* NEW */}
</nav>
```

#### Add Admin Route

```tsx
<Route path="/admin/design-system" element={<DesignSystemPage />} />
```

---

### Option 3: Conditional Development Route

Only show the route in development environment.

```tsx
function App() {
  return (
    <Routes>
      {/* ... existing routes ... */}

      {/* Design System - Dev Only */}
      {import.meta.env.DEV && (
        <Route path="/design-system" element={<DesignSystemPage />} />
      )}
    </Routes>
  );
}
```

---

## Using the Showcase Page

### Features

1. **Theme Toggle**: Test all components in light/dark themes instantly
2. **Component Examples**: See all components with proper usage
3. **Color Tokens**: Visual reference for semantic colors
4. **Typography Scale**: See all text sizes and styles
5. **Interactive Demos**: Test form components, hover states, etc.

### Development Workflow

1. **Component Development**:
   - Build new component
   - Add to showcase page
   - Test in both themes
   - Document usage

2. **Testing Tokens**:
   - Change token value in theme file
   - Refresh showcase page
   - See changes across all components

3. **Design Review**:
   - Share `/design-system` URL with team
   - Toggle themes to show consistency
   - Get feedback on component variants

---

## Customizing the Showcase

### Add New Component Section

Edit `ShowcasePage.tsx`:

```tsx
{/* Your New Component */}
<Card>
  <CardHeader>
    <CardTitle>Modal Component</CardTitle>
    <CardDescription>
      Modal dialogs using design system
    </CardDescription>
  </CardHeader>
  <CardContent>
    {/* Your component examples */}
  </CardContent>
</Card>
```

### Add Interactive Demo

```tsx
const [isOpen, setIsOpen] = useState(false);

<Button onClick={() => setIsOpen(true)}>
  Open Modal
</Button>

<Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
  {/* Modal content */}
</Modal>
```

---

## Production Considerations

### Remove from Production Build

**Option 1: Environment Variable**
```tsx
{import.meta.env.DEV && (
  <Route path="/design-system" element={<DesignSystemPage />} />
)}
```

**Option 2: Feature Flag**
```tsx
{config.enableDesignSystemShowcase && (
  <Route path="/design-system" element={<DesignSystemPage />} />
)}
```

**Option 3: Code Splitting**
```tsx
const DesignSystemPage = lazy(() =>
  import('./pages/DesignSystemPage').then(m => ({ default: m.default }))
);

// Only load in dev
{import.meta.env.DEV && (
  <Route path="/design-system" element={
    <Suspense fallback={<div>Loading...</div>}>
      <DesignSystemPage />
    </Suspense>
  } />
)}
```

---

## Testing with the Showcase

### Manual Testing Checklist

- [ ] All buttons render correctly
- [ ] All badges show proper colors
- [ ] Form components are accessible
- [ ] Alerts display appropriately
- [ ] Cards have correct spacing
- [ ] Theme toggle works instantly
- [ ] Typography scales correctly
- [ ] Colors are semantic (no hardcoded values)
- [ ] Hover states work
- [ ] Focus states are visible
- [ ] Disabled states are clear

### Browser Testing

Test the showcase page in:
- Chrome/Edge (Chromium)
- Firefox
- Safari
- Mobile browsers (responsive)

### Theme Testing

For each theme (light/dark):
1. Check color contrast (use browser DevTools)
2. Verify all text is readable
3. Ensure borders are visible
4. Check shadow visibility
5. Test focus indicators

---

## Sharing with Team

### Screenshots

Use the showcase page to generate screenshots:

1. Open `/design-system`
2. Toggle to desired theme
3. Screenshot sections
4. Share in design docs

### Live Demo

1. Deploy to staging environment
2. Keep `/design-system` route enabled
3. Share URL with team
4. Get feedback on components

### Documentation

Reference showcase page in documentation:

```markdown
See live examples at `/design-system` route
```

---

## Troubleshooting

### Components Not Rendering

**Issue**: Blank page or errors

**Solutions**:
- Check console for errors
- Verify all imports are correct
- Ensure ThemeProvider wraps the app
- Check design system dependencies installed

### Theme Not Switching

**Issue**: Theme toggle doesn't change colors

**Solutions**:
- Verify ThemeProvider is at app root
- Check CSS variables are applied
- Inspect `<html>` for style attributes
- Clear browser cache

### Styling Issues

**Issue**: Components look wrong

**Solutions**:
- Check Tailwind config is updated
- Verify token imports are correct
- Ensure no conflicting CSS
- Test in incognito mode (clean state)

---

## Next Steps

After integrating the showcase:

1. **Train team**: Show everyone the showcase page
2. **Reference in docs**: Link to it from README
3. **CI/CD**: Add visual regression tests
4. **Expand**: Add new components as you build them
5. **Maintain**: Keep showcase updated with latest components

---

## Quick Start

**Fastest way to see the showcase:**

```bash
# 1. Ensure design system dependencies are installed
cd frontend
npm install class-variance-authority clsx tailwind-merge

# 2. Create route file
# (Copy DesignSystemPage.tsx from above)

# 3. Add to router
# (Add Route as shown above)

# 4. Start dev server
npm run dev

# 5. Visit
# http://localhost:5173/design-system
```

Done! You now have a complete design system reference page.
