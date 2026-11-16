# Service Desk Frontend

A React frontend for the Service Desk application, built with TypeScript, Vite, and Tailwind CSS.

## Features

- 🔐 **Authentication** - JWT-based login/register with protected routes
- 🎫 **Ticket Management** - Create, view, filter, and update support tickets
- 💬 **Real-time Comments** - Add and view comments with ticket event polling
- ⚡ **Real-time Updates** - Event feed polling for live ticket updates
- 🎨 **Modern UI** - Clean, responsive design with Tailwind CSS
- 🔒 **Role-based Access** - Permission-aware UI components
- 📱 **Responsive** - Mobile-friendly layouts
- ⚙️ **Type-safe** - Full TypeScript support

## Tech Stack

- **Framework:** React 19
- **Build Tool:** Vite 7
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4
- **State Management:** Zustand
- **Server State:** TanStack Query v5
- **Routing:** React Router v7
- **Forms:** React Hook Form + Zod
- **HTTP Client:** Axios
- **UI Components:** Headless UI

## Getting Started

### Prerequisites

- Node.js 24+ for development and regression tests (locally verified with 25.2.1)
- npm 9+
- Backend API running on `localhost:8080`

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

After starting the development server, open [http://localhost:3000/](http://localhost:3000/). Keep the backend running on port 8080. Port 8080 serves API routes and health checks, so its `/` returning 404 is expected. The backend's Docker Compose does not start this frontend.

### Environment Variables

Create a `.env.development` file:

```env
VITE_API_URL=http://localhost:8080/api/v1
```

## Project Structure

```
src/
├── api/                    # API client and services
│   ├── client.ts           # Axios instance with interceptors
│   ├── auth.ts             # Authentication endpoints
│   ├── tickets.ts          # Ticket CRUD operations
│   └── comments.ts         # Comment operations
├── components/
│   ├── ui/                 # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Select.tsx
│   │   ├── Textarea.tsx
│   │   ├── Badge.tsx
│   │   ├── Card.tsx
│   │   ├── Table.tsx
│   │   ├── Avatar.tsx
│   │   ├── Modal.tsx
│   │   ├── Dropdown.tsx
│   │   ├── Spinner.tsx
│   │   ├── EmptyState.tsx
│   │   └── Field.tsx
│   └── common/             # Shared feature components
│       ├── ProtectedRoute.tsx
│       ├── Can.tsx
│       ├── ConnectionStatus.tsx
│       ├── ErrorBoundary.tsx
│       └── ToastContainer.tsx
├── hooks/                  # Custom React hooks
│   ├── useAuth.ts          # Authentication hooks
│   ├── useTickets.ts       # Ticket data hooks
│   ├── useComments.ts      # Comment data hooks
│   ├── useTicketEvents.ts  # Ticket events polling hook
│   └── useKeyboardShortcuts.ts
├── layouts/                # Page layouts
│   ├── AuthLayout.tsx      # Login/register layout
│   └── AppLayout.tsx       # Main app layout with sidebar
├── pages/                  # Route page components
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── DashboardPage.tsx
│   ├── TicketsPage.tsx
│   ├── TicketDetailPage.tsx
│   ├── NewTicketPage.tsx
│   └── NotFoundPage.tsx
├── stores/                 # Zustand stores
│   ├── authStore.ts        # Authentication state
│   └── uiStore.ts          # UI state (toasts, etc.)
├── types/                  # TypeScript interfaces
│   ├── ticket.ts
│   ├── user.ts
│   ├── comment.ts
│   └── api.ts
├── lib/                    # Third-party configurations
│   └── queryClient.ts
└── utils/                  # Utility functions
    └── index.ts
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server on port 3000 |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run test:unit` | Test session isolation, URL filters, pagination and timeline merging |
| `npm run check:e2e` | Type-check the browser tests and configuration |
| `npm run test:e2e` | Run Chromium workflows against the real API and disposable PostgreSQL |

## API Integration

The frontend integrates with the following backend endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | User login |
| POST | `/auth/register` | User registration |
| POST | `/auth/forgot-password` | Request a password recovery email without disclosing account existence |
| POST | `/auth/reset-password` | Redeem a single-use link and revoke existing sessions |
| POST | `/auth/invitations/preview` | Validate an invitation and show its organization and email |
| POST | `/admin/invitations` | Create an email-bound customer invitation |
| GET | `/admin/invitations` | Paginate the organization's invitations |
| DELETE | `/admin/invitations/:id` | Revoke an invitation |
| GET | `/tickets` | List tickets (with pagination & filters) |
| GET | `/tickets/counts` | Totals across all tickets visible to the current user |
| POST | `/tickets` | Create ticket |
| GET | `/tickets/:id` | Get ticket details |
| PATCH | `/tickets/:id/status` | Update ticket status |
| PATCH | `/tickets/:id/assignee` | Assign ticket |
| GET | `/tickets/:id/comments` | List comments |
| POST | `/tickets/:id/comments` | Add comment |
| GET | `/tickets/:id/events` | Ticket event feed (cursor-based) |
| GET | `/admin/users` | Search and paginate users by role and active status |
| POST | `/admin/users/:id/reset-password` | Queue a recovery email for a member |
| GET | `/me` | Profile, organization, roles and sign-in metadata |
| POST | `/me/password` | Verify current password, change it, revoke all sessions |
| POST | `/me/sign-out-everywhere` | Revoke every session including the current one |

## Authentication

Authentication uses JWT tokens stored in localStorage with automatic:
- Token attachment to API requests via Axios interceptors
- Token expiration checking
- Automatic redirect on 401 responses
- Persistent login across page refreshes

Every authenticated query key includes a session identifier. Signing out clears and cancels the query cache; signing in with a new token creates a fresh scope. Mutation callbacks retain the originating session, and permission-loading responses are ignored after that session changes. Login uses the user profile returned by the API.

Permission checks finish before protected pages render. Temporary failures and timeouts show a retry action while preserving the requested route. Unauthorized responses sign out. Role changes and password changes require sign-in again; assigning the same role does not revoke sessions.

Deploy the matching backend and apply all migrations through `000015_email_outbox` before deploying this frontend. Migration 12 introduces session versions, requiring older sessions to sign in again. Migrations 13–15 preserve existing users and roles.

## Organization onboarding

At `/register`, choose **Create organization** to create a new organization and become its administrator. The creator lands in User Management, where they can invite colleagues. To join an existing organization, open its invitation link or choose **Join organization** and enter the invitation code. The preview shows the organization and the invited email before account creation.

Admins create invitations in **User Management → Invitations**. The backend queues a Postmark email automatically, and the displayed link or code remains available for manual sharing. Invitations are tied to the entered email, expire after seven days, and work once. A new member joins as a customer; an admin can subsequently change their role. Revocation requires confirmation.

Invitation history shows both membership status and email status. Queued messages refresh while visible, with backoff after failures. **Sent** means Postmark accepted the email, not that it arrived in the inbox. Legacy invitations have **Not sent** status. A queued invitation accepted or revoked before submission is suppressed. Configure Postmark and `FRONTEND_URL` on the backend; no API key belongs in frontend environment variables.

Invitation secrets appear only when created and are not persisted in local storage or the query cache. Links use a URL fragment so the token is not sent in the page request; the fragment remains while filling out the form so reloading works, and disappears after successful registration. Existing accounts cannot join another organization through this flow. Organization names may repeat and do not grant membership.

## Password recovery

The login page links to `/forgot-password`, which displays the same confirmation for active, inactive, and unknown accounts. Recovery emails link to `/reset-password#token=...`. Links expire after one hour and work once; requesting one leaves the current password and sessions unchanged. Successful redemption revokes every session and requires sign-in with the new password. The reset token remains in the fragment during form entry to support reloads and is removed on success.

In User Management, **Reset Password** asks for confirmation before queuing the same recovery email. Administrators never see or choose a temporary password. The backend sends a confirmation email after successful recovery. Email-delivery errors do not claim that a message was sent.

## Real-time Updates

Ticket event feed provides live updates for:
- New comments on tickets (`COMMENT_ADDED` event)
- Ticket status changes (`STATUS_UPDATED` event)
- Ticket assignments (`TICKET_ASSIGNED` event)
- Ticket creation (`TICKET_CREATED` event)

The `useTicketEvents` hook handles:
- Polling the event feed every 5 seconds while visible and online
- Cursor-based incremental fetches
- Automatic TanStack Query invalidation on events
- A separate cursor and abort controller for each ticket and session, with obsolete responses ignored after navigation
- Exponential backoff with jitter after transient failures, capped at about one minute
- Stopping on authorization errors or a missing ticket

Persisted history loads newest pages through backward cursors and offers **Load older history**. The display merges comment events and legacy comments by ID, using event timestamps for stable ordering. Background refreshes preserve the comment draft; Ctrl/Cmd+Enter submits it. All, Comments and History views filter the same timeline.

## Regression checks

```sh
npm run build
npm run lint
npm run check:e2e
npm run test:unit
# Once, with Docker running and the backend checked out next to this directory:
npx playwright install chromium
npm run test:e2e
```

The Node tests exercise the actual authentication store and TanStack Query cache through Vite, plus pure URL, pagination and timeline behavior. They clear a dedicated local-storage file in `/tmp`.

Vite keeps separate dependency caches for development, unit tests (`test` mode), and browser tests (`e2e` mode). This lets tests run alongside the app without replacing the running server's React bundles. After installing dependency updates, restart the development server and reload open browser tabs so the renderer and lazy-loaded pages use the same React version. The admin browser regression covers a new organization's empty analytics, all three charts after its first ticket, reload, and navigation between Analytics and Users.

Browser tests use the sibling `../service-desk-backend` checkout, the Go version declared in its `go.mod`, and Docker. Playwright starts the real API with a disposable PostgreSQL 16 container and a test-only signing key, then Vite on port 13000. Ports 18080 and 18081 are reserved for the API and a test-only mailbox reader. No developer database or existing server is reused. Account emails use a real encrypted outbox in queue-only mode, so tests can follow their links without sending mail. The fixtures cover more than 100 closed tickets before an older active ticket. Workflows exercise organization creation, emailed invitations, self-service/admin recovery, one-use tokens, promotion, reload/retry, search/history, confirmation cancellation, session revocation across browsers, comment drafts, profile changes and shortcuts. Network-failure tests interrupt actual requests rather than substituting API responses.

GitHub Actions automatically runs build, lint, unit tests and browser-test type checks. To run the cross-repository browser job, manually dispatch **Frontend checks** with the matching backend commit or branch. If that repository is private, configure `SERVICE_DESK_READ_TOKEN` with read access to it; the default token is scoped to this repository. Browser failures retain traces/screenshots for seven days. See the [Playwright CI guide](https://playwright.dev/docs/ci-intro) and [checkout cross-repository instructions](https://github.com/actions/checkout#checkout-multiple-repos-private).

Dependency maintenance remains open: `npm audit` on 2026-10-19 reports 21 affected packages (16 high, 4 moderate, 1 low), including existing Axios, React Router and Vite versions. Adding Playwright did not change existing locked versions, and its three new packages have no findings in that report. Audit findings need applicability review and dependency updates with regression checks; a passing build does not resolve them.

## Permissions

The UI supports role-based access control with the `<Can>` component:

```tsx
<Can permission="tickets:assign">
  <AssignButton />
</Can>
```

Available permissions:

| Permission | UI Element |
|------------|------------|
| `tickets:create` | New Ticket button |
| `tickets:read` | Ticket list/details |
| `tickets:update:status` | Status dropdown |
| `tickets:assign` | Assignee selector |
| `comments:create` | Comment form |
| `comments:read` | Comments section |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `N` | Create new ticket |
| `/` | Focus search |
| `?` | Show shortcut help |
| `Esc` | Close a dialog |
| `Ctrl/Cmd+Enter` | Submit the comment draft |

Single-key shortcuts ignore text fields, modifiers, repeat presses and open dialogs. The help dialog includes a persisted switch to disable them. Help remains reachable from the header when shortcuts are disabled.

## Pages

### Dashboard (`/`)
- Overview statistics (open, in progress, resolved tickets)
- Recent active tickets fetched with a server-side filter before pagination
- Quick access to create new ticket

### Tickets List (`/tickets`)
- Search, status, priority, assignment and date filters stored in the URL
- All, Unassigned, Assigned to me, Open and High priority triage views, plus status filters for In progress and Closed
- First/previous/next navigation and 10/25/50 page sizes, using `hasMore` without invented totals
- Inline status changes, with confirmation before permanent closure
- Click-through to ticket details

### Ticket Detail (`/tickets/:id`)
- Full ticket information
- Status change dropdown (permission-gated)
- Comments section with real-time updates
- Live connection status indicator

### Profile (`/settings/profile`)
- Name, email, roles, permissions and account/sign-in dates
- Password change with current-password verification
- Confirmed sign-out from every session

### User Management (`/admin/users`)
- Searchable, paginated user directory with role and active-state filters
- Confirmed role changes, with session revocation after actual changes
- Email-bound invitation creation, link/code sharing, status history, and confirmed revocation

### New Ticket (`/tickets/new`)
- Form with title, description, priority
- Zod validation
- Redirects to ticket detail on success

## Deployment

### Build for Production

```bash
npm run build
```

The build output is in the `dist/` directory.

### Docker

```dockerfile
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Vercel

Create `vercel.json`:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Netlify

Create `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

MIT
