import { Modal, ModalTitle, ModalDescription, ModalBody, ModalFooter, Button } from '@/components/ui';
import { useAuthStore, useUIStore } from '@/stores';
import { shortcutRegistry } from '@/hooks/useKeyboardShortcuts';

export const ShortcutHelp = () => {
  const { shortcutHelpOpen, setShortcutHelpOpen, characterShortcutsEnabled, setCharacterShortcutsEnabled } = useUIStore();
  const permissions = useAuthStore((state) => state.permissions);
  return <Modal isOpen={shortcutHelpOpen} onClose={() => setShortcutHelpOpen(false)}>
    <ModalTitle>Keyboard shortcuts</ModalTitle>
    <ModalDescription>Single-key shortcuts work outside text fields and dialogs.</ModalDescription>
    <ModalBody><dl className="space-y-3">
      {shortcutRegistry.filter((shortcut) => !shortcut.permission || permissions.includes(shortcut.permission)).map((shortcut) => <div key={shortcut.key} className="flex justify-between"><dt>{shortcut.description}</dt><dd><kbd className="rounded border px-2 py-1">{shortcut.label}</kbd></dd></div>)}
      <div className="flex justify-between"><dt>Close dialog</dt><dd><kbd>Esc</kbd></dd></div>
      <div className="flex justify-between"><dt>Submit comment</dt><dd><kbd>Ctrl / Cmd + Enter</kbd></dd></div>
    </dl><label className="mt-6 flex gap-2"><input type="checkbox" checked={characterShortcutsEnabled} onChange={(event) => setCharacterShortcutsEnabled(event.target.checked)} />Enable single-key shortcuts</label></ModalBody>
    <ModalFooter><Button variant="outline" onClick={() => setShortcutHelpOpen(false)}>Close</Button></ModalFooter>
  </Modal>;
};
