import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AppLayout } from '@/layouts';
import { Button, Input, Textarea, Select, Card, Field, Label } from '@/components/ui';
import { useCreateTicket } from '@/hooks';

const ticketSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title is too long'),
  description: z.string().max(5000, 'Description is too long').optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
});

type TicketFormData = z.infer<typeof ticketSchema>;

export const NewTicketPage = () => {
  const navigate = useNavigate();
  const createTicket = useCreateTicket();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TicketFormData>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      priority: 'MEDIUM',
    },
  });

  const onSubmit = async (data: TicketFormData) => {
    try {
      const ticket = await createTicket.mutateAsync({
        title: data.title,
        description: data.description || '',
        priority: data.priority,
      });
      navigate(`/tickets/${ticket.id}`);
    } catch {
      // Error is handled by the mutation
    }
  };

  return (
    <AppLayout breadcrumbs={[{ label: 'Tickets', href: '/tickets' }, { label: 'New ticket' }]}>
      <div className="max-w-2xl mx-auto">
        <Card>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[var(--ui-text)]">Create New Ticket</h1>
            <p className="mt-1 text-[var(--ui-muted)]">
              Submit a new support ticket and we'll get back to you as soon as possible.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <Field error={errors.title?.message}>
              <Label htmlFor="title" required>
                Subject
              </Label>
              <Input
                id="title"
                placeholder="Brief description of the issue"
                error={!!errors.title}
                {...register('title')}
              />
            </Field>

            <Field error={errors.description?.message}>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={6}
                placeholder="Provide as much detail as possible about your issue..."
                error={!!errors.description}
                {...register('description')}
              />
              <p className="mt-1 text-sm text-[var(--ui-muted)]">
                Include any error messages, steps to reproduce, or relevant context.
              </p>
            </Field>

            <Field error={errors.priority?.message}>
              <Label htmlFor="priority" required>
                Priority
              </Label>
              <Select id="priority" error={!!errors.priority} {...register('priority')}>
                <option value="LOW">Low - General inquiry or minor issue</option>
                <option value="MEDIUM">Medium - Standard issue affecting work</option>
                <option value="HIGH">High - Critical issue requiring immediate attention</option>
              </Select>
            </Field>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--ui-border)]">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/tickets')}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={createTicket.isPending}>
                Create Ticket
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppLayout>
  );
};
