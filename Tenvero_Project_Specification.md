# Tenvero

> **One tenancy. Two sides. One trusted record.**

## 1. Product Overview

**Tenvero** is a private tenancy-management platform for landlords, tenants, co-owners, property managers, and authorized service providers.

It is **not** a property-search or rental-listing marketplace.

Properties are added manually by their owners or authorized managers. A tenant gains access only after receiving and accepting an invitation to a tenancy workspace.

Tenvero creates a shared, structured, and tamper-evident record of the complete landlord–tenant relationship, including:

- Tenancy terms
- Rent and payment history
- Move-in condition
- Maintenance requests
- Property-access permissions
- Documents and receipts
- Move-out condition
- Security-deposit settlement
- Communication and acknowledgements
- Audit history

The core product principle is:

> **Both parties should see the same factual history of the tenancy.**

---

## 2. Problem Statement

Rental relationships are commonly managed through disconnected systems:

- WhatsApp conversations
- Phone calls
- Payment screenshots
- Paper agreements
- Spreadsheets
- Unstructured maintenance complaints
- Informal move-in and move-out inspections

This creates disputes and confusion around:

- Whether rent was paid
- What condition the property was in
- Who was responsible for a repair
- Whether the landlord had permission to enter
- What damage existed before move-in
- Why money was deducted from the security deposit
- What either party previously agreed to

Tenvero replaces these scattered records with one shared tenancy workspace.

---

## 3. Product Positioning

Tenvero is a:

> **Shared tenancy operating system for managing rent, repairs, property access, evidence, and deposit settlement.**

It is designed equally for tenants and landlords.

It is not merely a landlord dashboard, rent tracker, or maintenance-ticket application.

---

## 4. Target Users

### Landlords

Landlords can:

- Add and manage properties
- Create tenancies
- Invite tenants
- Record rent and deposits
- Approve and manage repairs
- Request property access
- Maintain documents
- Complete move-in and move-out inspections
- Propose security-deposit deductions
- View tenancy history

### Tenants

Tenants can:

- Accept tenancy invitations
- Review tenancy terms
- View rent and payment records
- Download receipts
- Raise maintenance requests
- approve or reject access requests
- Participate in inspections
- Upload evidence
- Review proposed deposit deductions
- Complete settlement workflows

### Co-owners and Property Managers

Authorized users can:

- Manage selected properties
- Perform inspections
- Coordinate maintenance
- View relevant documents
- Handle payment records
- Communicate with tenants

Their permissions depend on the access granted by the property owner.

### Service Providers

Authorized plumbers, electricians, cleaners, and technicians can:

- View assigned maintenance jobs
- Accept or reject assignments
- Suggest visit times
- Update work status
- Upload invoices and completion evidence

They cannot access unrelated tenancy information.

### Platform Administrators

Administrators can:

- Manage user reports
- Review suspicious activity
- Handle account-support requests
- Review verification requests
- Manage platform-level configurations
- View system audit events
- Suspend abusive accounts

Administrators should not access private tenancy information unless required for support, security, or dispute handling, and such access must be audited.

---

## 5. Core Product Principles

### Private by Default

Properties and tenancies are never publicly searchable.

Only authorized users can access a tenancy workspace.

### Bilateral Verification

Important actions require acknowledgement from both sides where appropriate.

Examples include:

- Tenancy acceptance
- Move-in inspection completion
- Repair completion
- Property access
- Cash-payment acknowledgement
- Move-out inspection
- Deposit settlement

### Append-Only History

Important tenancy events should not silently disappear or be overwritten.

Corrections create new versions or amendment records rather than deleting the original history.

### Least-Privilege Access

Each user sees only the information required for their role and relationship to a property.

### Evidence Over Claims

Photographs, documents, timestamps, acknowledgements, invoices, and event histories support important tenancy decisions.

### Human Decision-Making

AI may assist with document extraction, image quality, or damage comparison, but it must not make final legal or financial decisions.

---

## 6. Authentication and Account Management

Users can:

- Create an account using email or phone number
- Choose a unique username
- Create a secure password
- Verify their email address or phone number
- Log in
- Log out
- Reset a forgotten password
- Change their password
- Enable two-factor authentication
- View active sessions and devices
- Revoke individual sessions
- Log out from all devices
- Switch between profiles and roles
- Export account data
- Request account deletion

### Authentication Security

- Passwords are never stored in plain text
- Passwords are hashed using Argon2id
- Short-lived access tokens are used
- Refresh tokens are securely rotated
- Refresh-token reuse is detected
- Verification and reset tokens expire
- Sensitive endpoints are rate limited
- Login attempts are monitored
- Suspicious logins may require additional verification
- Authentication cookies use `HttpOnly`, `Secure`, and appropriate `SameSite` settings

---

## 7. User Profiles and Role Switching

One account may have multiple roles.

Example:

- A tenant in Bengaluru
- A landlord in Raipur
- A co-owner of a family property
- A property manager for another unit

The user can switch between role-specific dashboards without creating unrelated accounts.

Roles are granted in relation to a particular property or tenancy rather than being treated only as global labels.

---

## 8. Property Management

A landlord or authorized property manager can manually create a property.

### Property Information

- Property name
- Complete address
- Geographic coordinates
- Property type
- Building name
- Unit or flat number
- Number of rooms
- Floor
- Furnishing status
- Parking information
- Utility information
- Emergency contact information
- Property photographs
- Ownership or authorization documents
- Internal notes

### Property Access

Properties are visible only to:

- Owners
- Authorized co-owners
- Assigned property managers
- Current tenants
- Authorized service providers
- Platform administrators with audited support access

---

## 9. Property Passport

Each property has a structured **Property Passport**.

It contains:

- Rooms and areas
- Appliances
- Furniture
- Fixtures
- Meter numbers
- Utility providers
- Keys and access devices
- Appliance serial numbers
- Purchase information
- Warranty documents
- Existing defects
- Repair history
- Important instructions
- Emergency shut-off information
- Owner-provided documents

The Property Passport belongs to the property.

Each tenancy receives a time-specific snapshot so that future changes do not modify the historical record of a previous tenancy.

---

## 10. Tenancy Creation

The landlord creates a tenancy by entering:

- Property and unit
- Tenant names
- Start date
- End date
- Monthly rent
- Rent due date
- Security-deposit amount
- Payment frequency
- Notice period
- Lock-in period
- Late-payment rules
- Maintenance responsibilities
- Utility responsibilities
- Included furniture and appliances
- Special conditions
- Rental agreement
- Emergency contacts

The system then creates a private invitation.

### Invitation Methods

- Email invitation
- Phone-number invitation
- Secure invitation link
- QR code
- In-app invitation for an existing user

### Tenant Acceptance

The tenant can:

- Review the tenancy details
- Review uploaded documents
- Accept the invitation
- Reject the invitation
- Request a correction
- Add co-tenants where permitted

The tenancy becomes active only after the required parties have accepted it.

---

## 11. Shared Tenancy Workspace

Every active tenancy has a shared workspace containing:

- Tenancy summary
- Participants
- Rent ledger
- Deposit record
- Documents
- Property Passport snapshot
- Move-in inspection
- Maintenance requests
- Access requests
- Notifications
- Structured communication
- Move-out inspection
- Deposit settlement
- Audit timeline

The workspace acts as the single source of truth for that tenancy.

---

## 12. Joint Move-In Inspection

The move-in inspection guides the landlord and tenant through the property room by room.

### Inspection Items

- Walls
- Ceiling
- Flooring
- Doors
- Windows
- Electrical fittings
- Plumbing
- Furniture
- Appliances
- Bathrooms
- Kitchen
- Balcony
- Parking area
- Utility meters
- Keys and access devices

### Evidence

Users can:

- Take photographs
- Record short videos
- Add written notes
- Mark existing damage
- Record meter readings
- Record appliance condition
- Confirm key counts
- Add supporting documents

### Evidence Metadata

Every uploaded item records:

- Uploader
- Upload timestamp
- Server timestamp
- File hash
- Room or inspection item
- Original file metadata
- Storage version
- Related tenancy
- Audit event

### Completion

Both parties review the final report.

They can:

- Accept it
- Request changes
- Add comments
- Complete digital acknowledgement

After acknowledgement, the report becomes locked. Amendments create new records without removing the original report.

---

## 13. Maintenance Management

Tenants can create maintenance requests.

### Request Information

- Category
- Description
- Photographs or video
- Urgency
- Preferred visit time
- Safety impact
- Affected room
- Date first noticed
- Temporary action already taken

### Maintenance Categories

- Plumbing
- Electrical
- Appliance
- Structural
- Pest control
- Water supply
- Security
- Cleaning
- Internet or utility
- Other

### Ticket State Machine

```text
Reported
  ↓
Acknowledged
  ↓
Awaiting Information
  ↓
Visit Scheduled
  ↓
In Progress
  ↓
Awaiting Tenant Confirmation
  ↓
Resolved
```

Additional terminal states:

- Rejected with reason
- Cancelled
- Duplicate
- Reopened

### Landlord and Manager Actions

- Request clarification
- Approve work
- Assign a service provider
- Suggest an appointment
- Record responsibility
- Add an estimated cost
- Upload a quotation
- Track completion
- Upload an invoice
- Mark the repair ready for confirmation

### Tenant Completion Confirmation

The tenant can:

- Confirm resolution
- Reopen the request
- Add final comments
- Upload evidence
- Rate the service experience

---

## 14. Consent-Based Property Access

Landlords and property managers create access requests before entering an occupied property.

### Access Request Information

- Reason for entry
- Requested date
- Start time
- Expected duration
- People attending
- Areas requiring access
- Whether the tenant must be present
- Emergency or normal request
- Supporting maintenance ticket

### Tenant Actions

- Approve
- Reject
- Suggest another time
- Permit access in their absence
- Add conditions
- Revoke approval before the visit where allowed

### Visit Record

The system records:

- Request creation
- Tenant response
- Changes
- Final approved time
- Attendees
- Check-in
- Check-out
- Visit notes
- Evidence
- Related maintenance work

Emergency access is handled through a separate workflow and requires a documented reason and enhanced audit logging.

---

## 15. Rent and Payment Ledger

Tenvero generates recurring rent charges for active tenancies.

### Supported Records

- Monthly rent
- Partial payments
- Advance payments
- Late payments
- Deposits
- Utility reimbursements
- Maintenance charges
- Adjustments
- Refunds
- Penalties where legally and contractually applicable

### Payment Methods

- Razorpay payment link
- UPI
- Bank transfer
- Cash
- Manually recorded external payment

### Online Payment Workflow

1. A payment request is generated.
2. The tenant completes payment.
3. The payment provider sends a webhook.
4. The backend verifies the webhook signature.
5. The event is processed idempotently.
6. The ledger is updated.
7. A receipt is generated.
8. Both parties receive a notification.

### Manual Payment Workflow

For bank transfer or cash:

1. One party records the payment.
2. Supporting evidence may be uploaded.
3. The other party confirms or disputes it.
4. The ledger reflects the final status.

### Payment Statuses

- Pending
- Processing
- Paid
- Partially paid
- Overdue
- Failed
- Refunded
- Disputed
- Cancelled

---

## 16. Receipts and Statements

The system can generate:

- Rent receipts
- Deposit acknowledgements
- Payment statements
- Outstanding-balance summaries
- Maintenance-expense records
- Final settlement statements

Documents are generated as PDFs and stored securely.

Each generated document includes:

- Document ID
- Relevant tenancy
- Creation timestamp
- Parties
- Amount
- Payment method
- Payment reference
- Verification status

---

## 17. Documents

Users can securely store and share tenancy-related documents.

### Document Types

- Rental agreement
- Addendum
- Identity-verification record
- Ownership or authorization document
- Payment receipt
- Invoice
- Quotation
- Warranty
- Move-in report
- Move-out report
- Deposit-settlement statement
- Other supporting evidence

### Document Security

- Private object storage
- Presigned uploads
- Short-lived signed downloads
- Encryption in transit and at rest
- File-size restrictions
- MIME-type verification
- Malware scanning
- Access logging
- Document versioning
- Retention policies

---

## 18. Structured Communication

Tenvero does not attempt to replace general-purpose messaging applications.

Communication is organized around tenancy events:

- Maintenance tickets
- Access requests
- Payment records
- Inspections
- Document reviews
- Deposit deductions
- Settlement discussions

Each conversation is associated with a specific workflow.

This keeps the communication contextual and auditable.

---

## 19. Notifications

Users receive relevant notifications through:

- In-app notifications
- Email
- SMS
- Push notifications when mobile support is introduced

### Notification Examples

- Tenancy invitation
- Invitation accepted
- Rent due
- Payment received
- Payment overdue
- Maintenance request created
- Visit scheduled
- Access request received
- Document awaiting review
- Move-out inspection scheduled
- Deposit deduction proposed
- Settlement completed

Users can configure notification preferences while essential security and transactional notifications remain mandatory.

---

## 20. Move-Out Inspection

The move-out inspection follows the same room-by-room structure as move-in.

The interface displays:

- Move-in photograph
- Move-out photograph
- Original condition
- Current condition
- Existing damage recorded at move-in
- Maintenance requests created during the tenancy
- Repair status
- Comments from both parties
- Proposed responsibility

Both parties can upload additional evidence and comments.

The completed move-out inspection is acknowledged by the required parties.

---

## 21. Security-Deposit Settlement

The landlord creates a settlement proposal containing:

- Original deposit
- Outstanding rent
- Outstanding utility charges
- Proposed damage deductions
- Cleaning deductions
- Other contractual deductions
- Supporting invoices or estimates
- Refund amount
- Proposed settlement date

### Deduction Record

Every deduction must include:

- Category
- Amount
- Explanation
- Related room or asset
- Supporting evidence
- Relevant inspection item
- Relevant maintenance history
- Agreement clause where applicable

### Tenant Actions

The tenant can:

- Accept a deduction
- Dispute a deduction
- Request evidence
- Submit counter-evidence
- Propose an alternative amount
- Accept the complete settlement

### Settlement Statuses

- Draft
- Proposed
- Under review
- Partially agreed
- Disputed
- Agreed
- Refund pending
- Settled
- Closed

Once settled, the platform generates a final statement acknowledged by both parties.

Tenvero records and facilitates the settlement but does not initially hold security-deposit funds.

---

## 22. Audit Timeline

The tenancy timeline records important events such as:

- Account invitation
- Tenancy acceptance
- Document upload
- Document replacement
- Inspection submission
- Inspection acknowledgement
- Maintenance status change
- Access approval
- Payment creation
- Payment confirmation
- Deposit proposal
- Dispute submission
- Settlement completion

### Audit Event Structure

Each event contains:

- Event ID
- Actor
- Actor role
- Event type
- Entity type
- Entity ID
- Timestamp
- Request ID
- IP and device metadata where appropriate
- Previous state reference
- New state reference
- Integrity hash

Audit records are append-only and cannot be modified through ordinary application operations.

---

## 23. Administrative System

The administration portal supports:

- User lookup
- Account suspension
- Verification-review workflows
- Reported-content review
- Support-case management
- Payment-event inspection
- Failed-job inspection
- Notification troubleshooting
- Audit-log review
- Feature-flag management
- System-health monitoring

All administrator access to private user data is itself logged.

---

## 24. Recommended Technology Stack

### Monorepo

- Turborepo
- pnpm workspaces

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Query
- React Hook Form
- Zod

### Backend

- Node.js
- NestJS
- TypeScript
- REST APIs
- OpenAPI documentation
- WebSockets for real-time updates

### Database

- PostgreSQL
- Prisma ORM
- Database migrations
- PostgreSQL JSONB for flexible inspection fields
- PostgreSQL full-text search
- Row-level isolation where appropriate

### Caching and Background Jobs

- Redis
- BullMQ

### File Storage

- Amazon S3
- CloudFront
- Presigned uploads and downloads
- S3 versioning

### Payments

- Razorpay
- Webhook signature verification
- Idempotent webhook processing

### Notifications

- Amazon SES for email
- SMS provider integration
- In-app notification service
- Web Push for PWA notifications

### Optional Processing Service

A separate Python FastAPI service may be introduced only for processing tasks such as:

- Image-quality validation
- Duplicate-image detection
- Move-in and move-out image comparison
- Document text extraction
- Sensitive-document redaction

The core business workflows remain in NestJS.

### Infrastructure

- Docker
- Docker Compose
- Amazon ECR
- Amazon ECS Fargate
- Amazon RDS for PostgreSQL
- Amazon ElastiCache for Redis
- Amazon S3
- Amazon CloudFront
- Application Load Balancer
- AWS Secrets Manager
- Route 53
- Terraform

### CI/CD

- GitHub Actions
- Automated linting
- Type checking
- Unit tests
- Integration tests
- End-to-end tests
- Docker image builds
- Database-migration checks
- Staging deployment
- Production deployment with approval controls

### Observability

- OpenTelemetry
- Structured JSON logs
- Sentry
- Metrics dashboards
- Distributed tracing
- Health endpoints
- Readiness endpoints
- Alerting

---

## 25. High-Level Architecture

```text
Users
  |
  v
Next.js Web Application
  |
  v
NestJS API
  |
  +-------------------+
  |                   |
  v                   v
PostgreSQL          Redis
  |                   |
  |                   +--> BullMQ Workers
  |
  +--> Audit Records
  |
  +--> Payment and Tenancy Data

NestJS API
  |
  +--> Amazon S3 / CloudFront
  |
  +--> Razorpay
  |
  +--> Email and SMS Providers
  |
  +--> Optional FastAPI Processing Service
```

The application begins as a **modular monolith**, not a collection of unnecessary microservices.

---

## 26. Backend Modules

The NestJS application contains the following modules:

- Auth
- Users
- Profiles
- Roles and Permissions
- Properties
- Property Passport
- Tenancies
- Invitations
- Inspections
- Maintenance
- Service Providers
- Access Requests
- Payments
- Receipts
- Documents
- Notifications
- Deposit Settlements
- Audit Logs
- Administration
- Health and Observability

Each module owns its business rules and exposes clearly defined services and APIs.

---

## 27. Core Database Entities

### Identity and Access

- `users`
- `user_credentials`
- `user_profiles`
- `user_sessions`
- `verification_tokens`
- `password_reset_tokens`
- `roles`
- `permissions`
- `role_assignments`

### Properties

- `properties`
- `property_units`
- `property_owners`
- `property_managers`
- `property_rooms`
- `property_assets`
- `property_documents`
- `property_access_roles`

### Tenancies

- `tenancies`
- `tenancy_participants`
- `tenancy_invitations`
- `tenancy_terms`
- `tenancy_documents`
- `tenancy_amendments`

### Inspections

- `inspections`
- `inspection_sections`
- `inspection_items`
- `inspection_observations`
- `inspection_media`
- `inspection_acknowledgements`

### Maintenance

- `maintenance_requests`
- `maintenance_comments`
- `maintenance_assignments`
- `maintenance_appointments`
- `maintenance_status_history`
- `maintenance_invoices`

### Property Access

- `access_requests`
- `access_request_attendees`
- `access_request_responses`
- `property_visits`

### Payments

- `rent_charges`
- `payments`
- `payment_allocations`
- `payment_webhook_events`
- `receipts`
- `refunds`
- `payment_disputes`

### Deposit Settlement

- `deposit_records`
- `settlement_proposals`
- `settlement_deductions`
- `settlement_evidence`
- `settlement_responses`
- `settlement_agreements`

### Platform Services

- `documents`
- `notifications`
- `notification_preferences`
- `audit_events`
- `support_cases`
- `admin_actions`
- `background_jobs`

---

## 28. Authorization Model

Tenvero requires more than basic role-based access control.

Authorization depends on:

- User role
- Property relationship
- Tenancy relationship
- Current tenancy status
- Resource ownership
- Explicit delegation
- Requested action

Example:

A landlord may view a tenant's payment ledger for their shared tenancy but cannot view the tenant's unrelated properties or other tenancies.

A service provider may view an assigned maintenance ticket but cannot access rent, deposit, or identity documents.

Authorization checks must be implemented in backend services and never rely solely on hidden frontend elements.

---

## 29. API Design

The backend exposes versioned REST APIs.

Example routes:

```text
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password

GET    /api/v1/properties
POST   /api/v1/properties
GET    /api/v1/properties/:propertyId
PATCH  /api/v1/properties/:propertyId

POST   /api/v1/tenancies
POST   /api/v1/tenancies/:tenancyId/invitations
POST   /api/v1/invitations/:token/accept

POST   /api/v1/tenancies/:tenancyId/inspections
POST   /api/v1/inspections/:inspectionId/items
POST   /api/v1/inspections/:inspectionId/acknowledge

POST   /api/v1/tenancies/:tenancyId/maintenance
PATCH  /api/v1/maintenance/:requestId/status

POST   /api/v1/tenancies/:tenancyId/access-requests
POST   /api/v1/access-requests/:requestId/respond

GET    /api/v1/tenancies/:tenancyId/ledger
POST   /api/v1/payments/create-link
POST   /api/v1/webhooks/razorpay

POST   /api/v1/tenancies/:tenancyId/settlements
POST   /api/v1/settlements/:settlementId/respond
```

All mutation endpoints use:

- Input validation
- Authorization guards
- Request IDs
- Idempotency where required
- Structured audit events
- Consistent error responses

---

## 30. Testing Strategy

### Unit Tests

Test:

- Business rules
- Permission checks
- Rent calculations
- State transitions
- Settlement calculations
- Token handling
- Notification rules

Tools:

- Jest or Vitest

### Integration Tests

Test:

- Database repositories
- Authentication
- Payment webhook handling
- Queue jobs
- File metadata
- Transactions
- Concurrency controls

Tools:

- Supertest
- Testcontainers
- Disposable PostgreSQL and Redis instances

### Frontend Tests

Test:

- Forms
- Validation
- Role switching
- Conditional interfaces
- Error states
- Loading states
- Accessibility

Tools:

- React Testing Library
- Vitest

### End-to-End Tests

Tools:

- Playwright

Critical workflows:

1. Registration, verification, login, and logout
2. Property creation and tenant invitation
3. Tenant invitation acceptance
4. Move-in inspection and bilateral acknowledgement
5. Maintenance request through resolution
6. Access request approval and visit completion
7. Rent payment and webhook confirmation
8. Manual payment acknowledgement
9. Move-out inspection
10. Deposit deduction dispute and final settlement
11. Authorization attempts by unrelated users
12. Account and role switching

### Performance Tests

Tools:

- k6

Test:

- Login throughput
- Dashboard queries
- Large inspection submissions
- Concurrent payment webhook delivery
- Notification bursts
- File-upload initiation
- Real-time event delivery

### Security Tests

- Dependency scanning
- Secret scanning
- Static analysis
- Authentication abuse tests
- Broken-access-control tests
- File-upload security tests
- Rate-limit tests
- CSRF protection tests
- Webhook replay tests
- Session-revocation tests

---

## 31. Security Requirements

- Argon2id password hashing
- Multi-factor authentication
- Encrypted network communication
- Encryption at rest
- Secure token rotation
- Rate limiting
- CSRF protection
- Content Security Policy
- Strict input validation
- SQL-injection protection
- Secure file handling
- Malware scanning
- Private object storage
- Idempotent webhook processing
- Audit logging
- Backup encryption
- Secrets stored outside source code
- Principle of least privilege
- Data-retention and deletion workflows
- Administrator access logging

---

## 32. Reliability Requirements

- Database backups
- Point-in-time recovery
- Retry policies
- Dead-letter queues
- Idempotent background jobs
- Graceful shutdown
- Health checks
- Readiness checks
- Transactional database operations
- Duplicate-event protection
- Payment reconciliation jobs
- Alerting for failed critical jobs
- Error monitoring
- Disaster-recovery documentation

---

## 33. User Experience Requirements

The product must be usable on both desktop and mobile browsers.

Key UX principles:

- Clear role-specific dashboards
- Simple property creation
- Guided inspections
- Strong empty states
- Explicit confirmation for important actions
- Visible status histories
- Accessible forms
- Mobile-friendly media capture
- Clear dispute workflows
- Plain-language financial records
- No hidden changes to shared records

The interface should avoid legal or property-management jargon where simpler language is possible.

---

## 34. Product Scope

Tenvero includes:

- Authentication
- Account and session management
- Role switching
- Private property creation
- Property Passport
- Tenant invitations
- Shared tenancy workspace
- Move-in inspections
- Maintenance workflows
- Property-access requests
- Rent and payment ledger
- Receipts
- Document storage
- Notifications
- Move-out inspections
- Deposit settlement
- Audit timeline
- Administration
- Testing
- CI/CD
- Cloud deployment
- Observability

---

## 35. Explicit Non-Goals

Tenvero will not include:

- Property discovery
- Public rental listings
- Property searching
- Broker listings
- Owner-to-applicant lead generation
- Public property profiles
- Marketplace functionality
- Property recommendation algorithms
- Rental-price prediction
- Buying or selling property
- Holding security deposits
- Acting as a legal arbitrator
- Making automatic legal decisions
- Making automatic deposit-deduction decisions

Properties exist in Tenvero only because an owner or authorized manager manually adds them.

---

## 36. Commercial Model

Possible subscription model:

### Individual Landlord

- Limited number of active properties
- Tenancy management
- Payment records
- Inspections
- Maintenance
- Deposit settlement

### Professional Landlord

- More active properties
- Property-manager access
- Advanced reports
- Bulk operations
- Priority support

### Property Management Business

- Multi-user organization
- Team roles
- Larger property limits
- Central administration
- Export and reporting
- API access where appropriate

Tenants should receive essential access to their tenancy workspace without being forced to purchase a subscription.

Payment-processing fees and optional verification services may be charged separately.

---

## 37. Product Differentiation

Tenvero is differentiated by combining:

- Equal visibility for tenants and landlords
- A shared tenancy timeline
- Joint move-in and move-out inspections
- Consent-based property access
- Structured maintenance responsibility
- Evidence-backed deposit deductions
- Bilateral acknowledgement
- Tamper-evident audit history
- India-focused payment workflows
- Private property management without marketplace noise

Its primary value is not simply collecting rent.

Its primary value is creating a trusted record of the complete tenancy relationship.

---

## 38. Resume and Portfolio Positioning

### Project Title

**Tenvero — Shared Tenancy and Property Operations Platform**

### Suggested Resume Description

Built a production-grade, multi-tenant property operations platform that enables landlords and tenants to manage tenancy onboarding, rent payments, inspections, maintenance, property-access permissions, document workflows, and evidence-backed deposit settlement through a shared audit timeline.

### Technology Tags

- Next.js
- React
- TypeScript
- NestJS
- Node.js
- PostgreSQL
- Prisma
- Redis
- BullMQ
- WebSockets
- Razorpay
- Amazon Web Services
- Docker
- Terraform
- GitHub Actions
- Playwright
- OpenTelemetry
- System Design
- REST APIs
- Role-Based Access Control
- Background Jobs
- Payment Webhooks
- Object Storage
- CI/CD

### Profile Positioning

> **Full-Stack Product Engineer — React, Next.js, TypeScript, Node.js, Python, PostgreSQL, and AWS**

---

## 39. Final Product Definition

Tenvero is a private, production-grade tenancy-management platform where landlords and tenants jointly manage:

- Their agreement
- Property condition
- Rent and payments
- Maintenance
- Access permissions
- Documents
- Move-out
- Deposit settlement

There is no public property inventory and no property-hunting marketplace.

Every property is manually added by its owner or authorized manager, and every tenant joins through a private invitation.
