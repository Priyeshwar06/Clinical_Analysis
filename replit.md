# Clinical Trial PDF Table Extraction Dashboard

## Overview

This is a full-stack web application designed to extract, analyze, and visualize tabular data from clinical trial PDF documents. The system processes PDFs containing visit schedules, assessment matrices, and protocol tables, then provides analytical insights including period analysis, visit mappings, and statistical summaries.

**Primary Purpose:** Automate the extraction of structured table data from clinical trial PDFs and present analytics on study visit schedules, assessment timelines, and protocol structures.

**Technology Stack:**
- Frontend: React with TypeScript, Vite, TailwindCSS, shadcn/ui components
- Backend: Express.js with TypeScript
- Database: PostgreSQL with Drizzle ORM
- PDF Processing: pdf-parse, pdf-to-png-converter
- UI Framework: Radix UI primitives

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Component-Based Design:**
- Built on React 18 with TypeScript for type safety
- Uses Wouter for lightweight client-side routing (/, /extract, /analysis)
- shadcn/ui component library with "new-york" style variant for consistent design system
- TanStack Query (React Query) for server state management and API data fetching

**Key Design Patterns:**
- Component composition using Radix UI primitives (dialogs, dropdowns, tooltips, etc.)
- Custom hooks for mobile detection and toast notifications
- Path aliases for clean imports (@/, @shared/, @assets/)
- Separation of concerns: pages, components, hooks, and lib utilities

**State Management Strategy:**
- Server state managed by React Query with infinite stale time and disabled refetching
- Local UI state managed with React hooks
- No global state management library (Redux/Zustand) - relies on React Query cache

### Backend Architecture

**Express Server Design:**
- RESTful API with TypeScript
- File upload handling via Multer with 50MB limit and PDF-only filtering
- In-memory storage implementation (MemStorage class) for rapid development
- Designed for future PostgreSQL migration via storage interface abstraction

**API Endpoints:**
- GET /api/extractions - List all extractions
- GET /api/extractions/:id - Get single extraction with analysis
- POST /api/extractions/upload - Upload and process PDF

**PDF Processing Pipeline:**
1. Accept PDF upload via multipart form data
2. Extract text and convert pages to images (max 10 pages)
3. Perform table extraction (structure not fully implemented in visible code)
4. Analyze extracted data for periods, visits, and statistics
5. Store results with metadata (filename, file size, timestamps, status)

**Analysis Functions:**
- Period Analysis: Maps time periods to visit identifiers
- Visit Mapping: Tracks which assessments occur at which visits
- Statistics: Calculates totals for visits, periods, assessments, and rows

### Data Storage

**Database Schema (Drizzle ORM):**
```typescript
extractions table:
- id (varchar, primary key, auto-generated UUID)
- filename (text)
- fileSize (integer)
- status (text: "processing" | "success" | "failed")
- uploadedAt (timestamp, auto-generated)
- completedAt (timestamp, nullable)
- rowsExtracted (integer, nullable)
- extractedData (jsonb - stores headers and rows)
- periodAnalysis (jsonb - period-to-visits mapping)
- visitMapping (jsonb - assessment-to-visits mapping)
- statistics (jsonb - aggregated metrics)
- errorMessage (text, nullable)

users table:
- id (varchar, primary key)
- username (text, unique)
- password (text)
```

**Storage Abstraction:**
- IStorage interface defines contract for data operations
- MemStorage provides in-memory implementation for development
- Designed to swap to PostgreSQL via Drizzle ORM without changing API layer
- Connection configured via DATABASE_URL environment variable

### Design System

**Tailwind Configuration:**
- Custom border radius values (lg: 9px, md: 6px, sm: 3px)
- HSL-based color system with CSS variables for theme support
- Dark mode support via class-based toggling
- Custom spacing primitives: 2, 4, 6, 8, 12, 16 units

**Typography System:**
- Primary: Inter font for readability
- Monospace: JetBrains Mono for data/technical content
- Hierarchy: 3xl (titles), xl (sections), base (subsections), sm (body), xs (meta)

**Component Patterns:**
- Cards with p-6 padding, rounded-lg borders
- Three-column grid layouts for statistics cards
- Fixed 240px sidebar with expandable/collapsible states
- Consistent 8-unit spacing between major sections

### External Dependencies

**Third-Party Services:**
- Neon Database (Serverless PostgreSQL via @neondatabase/serverless)
- Google Fonts (Inter, Architects Daughter, DM Sans, Fira Code, Geist Mono)

**Key NPM Packages:**
- @radix-ui/* - Accessible UI primitives (20+ components)
- drizzle-orm & drizzle-kit - Type-safe ORM and migrations
- react-hook-form & @hookform/resolvers - Form validation
- date-fns - Date manipulation
- multer - File upload handling
- pdf-parse & pdf-to-png-converter - PDF processing
- class-variance-authority & clsx - Dynamic className generation
- zod - Runtime type validation

**Development Tools:**
- Vite for fast development and optimized builds
- esbuild for server bundling
- tsx for TypeScript execution
- TypeScript with strict mode enabled
- ESNext module system

**Attached Assets:**
- Python scripts for advanced OCR and table extraction (Camelot, Mistral OCR, Groq API)
- Streamlit application for alternative PDF processing workflow
- These appear to be prototypes or alternative implementations not integrated into the main TypeScript application