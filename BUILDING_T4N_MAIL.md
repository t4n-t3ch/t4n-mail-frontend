Building T4N Mail
Overview

T4N Mail is a full-stack SaaS platform designed to replace multiple business tools with a single, affordable solution.

It combines:

Shared support inbox (like Zendesk)
Cold outreach campaigns (like Lemlist)
AI-powered email replies (like OpenAI tools)
Core Idea

Replace 3+ subscriptions with one simple monthly plan.

Built for:

Indie hackers
SaaS founders
Small agencies
System Architecture

T4N Mail is built as a modern distributed SaaS system:

Client (Next.js)
   ↓
API (Express)
   ↓
Database (PostgreSQL via Supabase)
   ↓
Queue (Redis + BullMQ)
   ↓
External Services (Mailgun, Resend, Stripe, Groq)
Tech Stack
Layer	Technology
Frontend	Next.js 16 + TypeScript + Tailwind CSS
Backend	Node.js + Express + TypeScript
Database	PostgreSQL via Supabase + Prisma
Queue	Redis (Upstash) + BullMQ
Auth	JWT + bcrypt
Payments	Stripe
AI	Groq (LLaMA 3.3 70B) branded as T4N AI
Email Inbound	Mailgun (webhooks)
Email Outbound	Resend API
Domains	Porkbun API
Hosting	Vercel (frontend) + Render (backend)
Live Services
App: https://app.t4nmail.com
Frontend (Vercel): https://t4n-mail-frontend.vercel.app
Backend (Render): https://t4n-mail.onrender.com
Database: Supabase PostgreSQL
Core Features
Shared Inbox
Threaded conversations (email-style)
Team assignment
Internal notes
Tags and status (open / pending / closed)
Thread matching via In-Reply-To headers
AI Assistant (T4N AI)
Reply suggestions
Context-aware responses
Built using Groq LLaMA model
Cold Outreach
Campaign builder
Email sequences
Contact management
Domain and Email System
Domain search via Porkbun API
Domain purchase with automated DNS setup
Manual domain connection (DNS configuration)
Business email address support
Billing System
Stripe checkout and webhooks
Tier-based subscriptions
Domain add-on model
Repository Structure
t4n-mail/ (private)
├── frontend/        # Next.js app
└── backend/         # Express API + workers

t4n-mail-frontend/ (public)
└── frontend/        # Public UI repo
Current Status
Completed
Backend deployed to Render
Frontend deployed to Vercel with custom domain
Supabase PostgreSQL connected
Redis (Upstash) configured with BullMQ
JWT authentication (signup/login)
Inbound email via Mailgun (webhooks)
Outbound email via Resend
Full inbox system (threads, replies, notes, tags)
AI reply generation via Groq
Thread matching using email headers
Contact auto-creation from inbound emails
Team assignment system
Stripe integration (checkout + webhooks)
Domain search integration
Cold outreach campaign builder
DNS configuration (SPF, DKIM, MX, DMARC)
In Progress
Domain purchase flow (end-to-end testing)
Domain add-on billing integration
Inbox UI polish (mobile responsiveness and compose UX)
Planned
Email open and bounce tracking
Rate limiting and monitoring
Dedicated worker process for BullMQ
Campaign auto-pausing on high bounce rate
GDPR compliance and account deletion
Multi-mailbox routing per workspace
Production error monitoring
SMTP sending option
Unsubscribe automation for outreach
Key Engineering Decisions
Queue-Based Processing

BullMQ with Redis is used for handling asynchronous tasks such as sending emails and campaign execution, preventing API blocking and improving scalability.

Webhook-Driven Email Flow

Mailgun processes inbound emails via webhooks, while Resend handles outbound delivery. This enables real-time thread updates.

AI Integration

AI is embedded directly into the inbox workflow, allowing users to generate replies without leaving the interface.

Multi-Service Integration

The platform integrates several external services:

Stripe for billing
Porkbun for domain management
Mailgun and Resend for email infrastructure
Groq for AI processing
Final Note

T4N Mail is an ongoing project aimed at becoming a cost-effective alternative to modern business communication stacks.

The goal is to simplify business email, support, and outreach into a single platform.
