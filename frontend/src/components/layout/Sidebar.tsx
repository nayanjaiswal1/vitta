import { useState } from 'react';
import Logo from './Logo';
import { NavLink, useNavigate } from 'react-router-dom';
import * as Collapsible from '@radix-ui/react-collapsible';
import { useAuthStore } from '@stores/authStore';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { FeatureFlag } from '@/types/settings.types';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/design-system';
import { Lock, ChevronDown, Settings, ChevronsUpDown } from 'lucide-react';
import {
  coreMenuItems,
  menuGroups,
  systemMenuItems,
  adminMenuItems,
  SidebarMenuItem,
  SidebarMenuGroup,
} from '@/config/sidebar.config';

interface NavItemProps {
  item: SidebarMenuItem;
}

function NavItem({ item }: NavItemProps) {
  const Icon = item.icon;

  // Only check access if a feature flag is specified
  // Backend determines all access via allowedFeatures array
  const shouldCheckAccess = !!item.feature;
  const { hasAccess } = useFeatureAccess(item.feature || FeatureFlag.DASHBOARD);

  // Show locked state only if feature check is needed and user doesn't have access
  if (shouldCheckAccess && !hasAccess) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex cursor-not-allowed items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-muted-foreground/60 opacity-60 transition-colors hover:bg-muted">
              <Icon className="h-[18px] w-[18px] flex-shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              <Lock className="h-3 w-3 flex-shrink-0" />
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>Upgrade to unlock this feature</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <NavLink
      to={item.href}
      end={item.href === '/'}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
          isActive
            ? 'bg-primary/[0.09] font-semibold text-foreground'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`h-[18px] w-[18px] flex-shrink-0 ${isActive ? 'text-primary' : ''}`}
            aria-hidden="true"
          />
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge && (
            <span
              className={`ml-auto flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isActive ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
              }`}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

interface CollapsibleMenuGroupProps {
  group: SidebarMenuGroup;
}

function CollapsibleMenuGroup({ group }: CollapsibleMenuGroupProps) {
  const [isOpen, setIsOpen] = useState(group.defaultOpen || false);

  return (
    <Collapsible.Root open={isOpen} onOpenChange={setIsOpen}>
      <Collapsible.Trigger className="flex w-full items-center justify-between px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80 transition-colors hover:text-foreground">
        <span>{group.label}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </Collapsible.Trigger>
      <Collapsible.Content className="mt-1 space-y-1 overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        {group.items.map((item) => (
          <NavItem key={item.id} item={item} />
        ))}
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

export default function Sidebar() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // Check if user has access to any admin features (backend-driven)
  const hasAdminAccess = user?.allowedFeatures?.includes(FeatureFlag.ADMIN_PANEL) || false;

  const initials =
    `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    'U';
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'Account';

  return (
    <div className="flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar">
      {/* Header */}
      <div
        className="group flex h-16 flex-shrink-0 cursor-pointer items-center border-b border-sidebar-border px-6 transition-colors hover:bg-muted/50"
        role="banner"
      >
        <Logo />
      </div>

      {/* Scrollable navigation */}
      <nav
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-4"
        aria-label="Main navigation"
      >
        {/* Core Navigation (always visible) */}
        <div className="space-y-1">
          {coreMenuItems.map((item) => (
            <NavItem key={item.id} item={item} />
          ))}
        </div>

        {/* Grouped Navigation (collapsible) */}
        <div className="mt-1 space-y-1">
          {menuGroups.map((group) => (
            <CollapsibleMenuGroup key={group.id} group={group} />
          ))}
        </div>

        {/* Admin Section - Show only if backend grants ADMIN_PANEL feature */}
        {hasAdminAccess && (
          <div className="mt-1">
            <div className="px-3 pb-1 pt-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/80">
                Admin
              </h3>
            </div>
            <div className="space-y-1">
              {adminMenuItems.map((item) => (
                <NavItem key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* System Navigation + user (pinned at bottom) */}
      <div className="shrink-0 border-t border-sidebar-border bg-sidebar px-3 py-3">
        <div className="space-y-1">
          {systemMenuItems.map((item) => (
            <NavItem key={item.id} item={item} />
          ))}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Profile menu"
              title={user?.email ?? displayName}
              className="mt-2 flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold leading-tight text-foreground">
                  {displayName}
                </span>
                {user?.email && (
                  <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                    {user.email}
                  </span>
                )}
              </span>
              <ChevronsUpDown
                className="h-4 w-4 flex-shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuItem onSelect={() => navigate('/settings/appearance')} className="gap-3">
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>Settings</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
