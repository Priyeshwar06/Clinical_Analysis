# Clinical Trial Dashboard Design Guidelines

## Design Approach
**System-Based:** Modern data application aesthetic drawing from Linear's clarity, Notion's hierarchy, and Material Design's structured patterns. Prioritizes information density, scanability, and professional credibility for clinical research users.

## Typography

**Font Stack:**
- Primary: Inter (Google Fonts) - exceptional readability for data
- Monospace: JetBrains Mono - for data values, IDs, technical details

**Hierarchy:**
- Page Titles: text-3xl font-bold (main page headings)
- Section Headers: text-xl font-semibold (card titles, section dividers)
- Subsection Headers: text-base font-medium (table headers, form labels)
- Body Text: text-sm (data rows, descriptions, help text)
- Caption/Meta: text-xs text-gray-600 (timestamps, footnotes, counts)

## Layout System

**Spacing Primitives:** Use Tailwind units of **2, 4, 6, 8, 12, 16** exclusively
- Component padding: p-6
- Section spacing: space-y-8
- Card gaps: gap-4
- Tight groupings: gap-2
- Page margins: px-8 py-6

**Grid Structure:**
- Sidebar: Fixed 240px width (w-60)
- Main content: flex-1 with max-w-7xl centering
- Two-column layouts: grid grid-cols-1 lg:grid-cols-2 gap-8
- Three-column cards: grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6

## Component Library

### Navigation Sidebar
- Fixed left sidebar, full height
- Logo/brand area at top (h-16)
- Navigation items: py-3 px-4, left-aligned
- Active state: visual indicator (border-l-4)
- Icon + label pattern for each item
- Bottom section for user profile/settings

### Home Dashboard
- **Statistics Cards Row:** 3-column grid showing key metrics (Total Extractions, Success Rate, Recent Activity)
- **Recent Extractions Table:** Full-width table with columns: Filename, Date, Status, Actions
- **Quick Actions Panel:** Card with primary action buttons (New Extraction, View Reports)
- Each stat card: p-6, rounded-lg border, includes large number display + label + trend indicator

### Table Extraction Page
- **Upload Zone:** Large dropzone area (min-h-64) with drag-and-drop, dashed border, centered icon + text
- **Processing Status:** Progress indicator showing extraction phases
- **Preview Panel:** Sticky sidebar (w-80) showing PDF thumbnail while main area shows extracted table
- **Table Viewer:** Full-width scrollable table with sticky header, alternating row backgrounds

### Data Tables
- Header row: font-medium, border-b-2
- Data rows: text-sm, border-b, hover:bg-gray-50
- Actions column: right-aligned, icon buttons
- Sortable columns: clickable headers with sort indicator
- Search bar: positioned top-right above table
- Pagination: bottom-center with page numbers

### Analysis Page
- **Tabbed Interface:** Horizontal tabs (Period Analysis, Visit Mapping, Statistics)
- **Charts Section:** grid grid-cols-1 lg:grid-cols-2 gap-8 for side-by-side visualizations
- **Summary Cards:** Small stat cards (p-4) in grid layout showing computed metrics
- **Export Section:** Card with download buttons for CSV/Excel, positioned prominently

### Forms & Inputs
- Label: text-sm font-medium mb-2
- Input fields: px-4 py-2, rounded-md border
- File upload: Custom styled with button + filename display
- Buttons: px-6 py-2.5, rounded-md, font-medium
- Primary action: Prominent positioning, filled style
- Secondary actions: Outlined or ghost style

### Cards & Containers
- Standard card: rounded-lg border shadow-sm p-6
- Nested cards: p-4 (reduced padding)
- Section dividers: border-t with mt-8 pt-8
- Empty states: Centered content with icon, heading, description, action button

### Status Indicators
- Pills/badges: px-3 py-1 rounded-full text-xs font-medium
- Icon + text pattern for status messages
- Success/Error/Warning states clearly differentiated through icons and text

## Accessibility
- All interactive elements: Minimum 44px touch target
- Form inputs: Associated labels, clear focus states
- Tables: Proper th/td structure, scope attributes
- Keyboard navigation: Tab order follows visual hierarchy
- Focus indicators: ring-2 ring-offset-2 on focus

## Images
**No hero image required.** This is a utility application.

**Icons:**
- Use Heroicons (outline for navigation, solid for status indicators)
- Icon size: 20px (w-5 h-5) for navigation, 16px (w-4 h-4) for inline elements
- PDF thumbnail previews: 120px × 160px aspect ratio

## Key Principles
- **Information First:** Maximize data visibility, minimize decoration
- **Consistent Density:** Uniform spacing creates predictable scanning patterns
- **Clear Hierarchy:** Size and weight differences guide attention
- **Functional Affordances:** Interactive elements look clickable
- **Professional Restraint:** Clean, clinical aesthetic appropriate for medical research context