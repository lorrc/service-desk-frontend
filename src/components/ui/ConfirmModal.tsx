import { Button } from './Button';
import { Modal, ModalTitle, ModalDescription, ModalFooter } from './Modal';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  isPending?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmModal = ({ isOpen, title, description, confirmLabel, isPending = false, error, onClose, onConfirm }: ConfirmModalProps) => (
  <Modal isOpen={isOpen} onClose={() => { if (!isPending) onClose(); }} size="sm">
    <ModalTitle>{title}</ModalTitle>
    <ModalDescription>{description}</ModalDescription>
    {error && <p role="alert" className="mt-3 text-sm text-[var(--ui-danger)]">{error}</p>}
    <ModalFooter>
      <Button variant="outline" disabled={isPending} onClick={onClose} autoFocus>Cancel</Button>
      <Button variant="danger" isLoading={isPending} onClick={onConfirm}>{confirmLabel}</Button>
    </ModalFooter>
  </Modal>
);
