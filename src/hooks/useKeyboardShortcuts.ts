import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useUIStore } from '@/stores';

export const shortcutRegistry = [
  { key: 'n', label: 'N', description: 'Create new ticket', permission: 'tickets:create' },
  { key: '/', label: '/', description: 'Focus ticket search', permission: 'tickets:read' },
  { key: '?', label: '?', description: 'Show keyboard shortcuts', permission: undefined },
];

export const useKeyboardShortcuts = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const auth = useAuthStore.getState();
      const ui = useUIStore.getState();
      if (!auth.isAuthenticated || auth.isLoading || auth.bootstrapError || !ui.characterShortcutsEnabled || event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
      const shortcut = shortcutRegistry.find((item) => item.key === event.key.toLowerCase());
      if (!shortcut || (event.shiftKey && shortcut.key !== '?') || (shortcut.permission && !auth.hasPermission(shortcut.permission))) return;
      event.preventDefault();
      if (shortcut.key === 'n') navigate('/tickets/new');
      if (shortcut.key === '/') document.querySelector<HTMLInputElement>('[data-search]')?.focus();
      if (shortcut.key === '?') ui.setShortcutHelpOpen(true);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);
};
