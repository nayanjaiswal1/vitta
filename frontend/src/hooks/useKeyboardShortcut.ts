import { useEffect, useCallback, useRef } from 'react';

type ModifierKey = 'ctrl' | 'alt' | 'shift' | 'meta';

export interface KeyboardShortcutOptions {
  /**
   * The key to listen for (e.g., 'k', 'Enter', 'Escape')
   */
  key: string;
  /**
   * Modifier keys that must be pressed (ctrl, alt, shift, meta/cmd)
   */
  modifiers?: ModifierKey[];
  /**
   * Callback function to execute when shortcut is triggered
   */
  callback: () => void;
  /**
   * Whether the shortcut is enabled
   */
  enabled?: boolean;
  /**
   * Whether to prevent default browser behavior
   */
  preventDefault?: boolean;
  /**
   * Whether to stop event propagation
   */
  stopPropagation?: boolean;
  /**
   * Description of the shortcut (for accessibility/documentation)
   */
  description?: string;
  /**
   * Elements to ignore (e.g., don't trigger in input fields)
   */
  ignoreElements?: string[];
}

function checkShortcutMatch(event: KeyboardEvent, options: KeyboardShortcutOptions): boolean {
  const {
    key,
    modifiers = [],
    enabled = true,
    ignoreElements = ['INPUT', 'TEXTAREA', 'SELECT'],
  } = options;

  if (!enabled) return false;

  const target = event.target as HTMLElement;
  if (ignoreElements && ignoreElements.includes(target.tagName)) return false;
  if (target.isContentEditable) return false;

  const keyMatches = event.key.toLowerCase() === key.toLowerCase();
  if (!keyMatches) return false;

  const ctrlMatch = modifiers.includes('ctrl') ? event.ctrlKey : !event.ctrlKey;
  const altMatch = modifiers.includes('alt') ? event.altKey : !event.altKey;
  const shiftMatch = modifiers.includes('shift') ? event.shiftKey : !event.shiftKey;
  const metaMatch = modifiers.includes('meta') ? event.metaKey : !event.metaKey;

  let commandMatch = true;
  if (modifiers.includes('ctrl') || modifiers.includes('meta')) {
    commandMatch = event.ctrlKey || event.metaKey;
    if (modifiers.includes('ctrl') && modifiers.includes('meta')) {
      commandMatch = event.ctrlKey && event.metaKey;
    }
  } else {
    commandMatch = !event.ctrlKey && !event.metaKey;
  }

  if (!ctrlMatch || !altMatch || !shiftMatch) return false;

  if (modifiers.includes('ctrl') || modifiers.includes('meta')) {
    if (!commandMatch) return false;
  } else {
    if (!metaMatch) return false;
  }

  return true;
}

/**
 * Hook to register keyboard shortcuts for improved accessibility
 * Implements WCAG 2.1 AA keyboard accessibility requirements
 */
export function useKeyboardShortcut(options: KeyboardShortcutOptions) {
  const {
    callback,
    preventDefault = true,
    stopPropagation = false,
    enabled = true,
    key,
    modifiers,
  } = options;
  const callbackRef = useRef(callback);

  // Keep callback ref updated
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (checkShortcutMatch(event, options)) {
        if (preventDefault) event.preventDefault();
        if (stopPropagation) event.stopPropagation();
        callbackRef.current();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      key,
      JSON.stringify(modifiers),
      enabled,
      preventDefault,
      stopPropagation,
      JSON.stringify(options.ignoreElements),
    ],
  );

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown, enabled]);

  // Return shortcut info for accessibility
  return {
    key: options.key,
    modifiers: options.modifiers,
    description: options.description,
    enabled: options.enabled,
  };
}

/**
 * Hook to register multiple keyboard shortcuts
 */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcutOptions[]) {
  const shortcutsRef = useRef(shortcuts);

  useEffect(() => {
    shortcutsRef.current = shortcuts;
  }, [shortcuts]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      shortcutsRef.current.forEach((options) => {
        if (checkShortcutMatch(event, options)) {
          if (options.preventDefault !== false) event.preventDefault();
          if (options.stopPropagation) event.stopPropagation();
          options.callback();
        }
      });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return shortcuts;
}

/**
 * Format keyboard shortcut for display
 */
export function formatShortcut(key: string, modifiers: ModifierKey[] = []): string {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const parts: string[] = [];

  if (modifiers.includes('ctrl') || modifiers.includes('meta')) {
    parts.push(isMac ? '⌘' : 'Ctrl');
  }
  if (modifiers.includes('alt')) {
    parts.push(isMac ? '⌥' : 'Alt');
  }
  if (modifiers.includes('shift')) {
    parts.push(isMac ? '⇧' : 'Shift');
  }

  // Format key
  const formattedKey = key.length === 1 ? key.toUpperCase() : key;
  parts.push(formattedKey);

  return parts.join(isMac ? '' : '+');
}
