# 🏙️ Community Hero — Hyperlocal Problem Solver

**Community Hero** is an AI-powered hyperlocal civic issue reporting platform built to connect active citizens with neighborhood volunteers and local government authorities. The application operates under a unified vision: **Citizens report, neighbors fix small issues, and collective community pressure forces government response for major concerns.**

---

## 🚀 Key Features

### 1. Dual-Track Resolution System
- **🔨 Community Track**: Small-scale issues (e.g. potholes, broken streetlights) are routed to local volunteers. Neighbors can review issues, click **"I Want to Help!"**, select their contribution category (Manual Labor, Equipment, Funding, Expertise), and describe their plan of action.
- **🏛️ Government Track**: High-severity, critical issues, or low-severity issues that gain **10+ community upvotes** are automatically escalated to the official Government Track to demand formal action.

### 2. Public Shame Counter & Viral Petitioning
- **⏳ Urgency Warnings**: If an issue remains unresolved for 3–7 days, an orange warning banner alert shows: `X days without action — Community is waiting`.
- **🚨 Public Shame Banner**: If an issue is left unresolved for 7+ days, a pulsing red banner calls out: `🚨 IGNORED FOR X DAYS — Authorities have not responded!`.
- **✍️ Demand Action Petitions**: Citizens can sign a petition for escalated concerns. Features **Trending** (10+ signs) or **Viral** (50+ signs) status updates to maximize administrative visibility.
- **📢 Spread the Word**: Instant sharing configurations for WhatsApp, Twitter/X, and clipboard copying to spread awareness.

### 3. Gemini Vision AI Analysis
- Integrates **Gemini 1.5** to scan uploaded issue photographs, automatically generating matching confidence metrics, safety risk flags (identifying structural hazards), and estimating the number of affected citizens.

### 4. Interactive Mapping
- Built with **Google Maps JS API**. Interactive pins map all active concerns, color-coded by severity (low: green, medium: amber, high: red, critical: purple) with complete info-bubble popups.

### 5. Secure Administrative Panel
- Protected admin routes (`/admin`) restricted to profiles with `is_admin = true`.
- Allows government representatives to filter all reports, perform single/bulk status updates, and compose **Official Administrative Responses** appearing directly on the public issue timeline.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Lucide Icons, React Hot Toast
- **Database & Storage**: Supabase (PostgreSQL, Storage buckets, Realtime channels, RLS policies)
- **AI Integrations**: Gemini Vision API (`@google/generative-ai`)
- **Maps Integration**: Google Maps JavaScript API (`@googlemaps/js-api-loader`)

---

## 💻 Local Setup Instructions

### 1. Prerequisites
- **Node.js** (v18+)
- **Supabase Account** and Project database
- **Gemini API Key** (from Google AI Studio)
- **Google Maps API Key** (with Maps SDK and Geocoding API enabled)

### 2. Installation
Clone the repository:
```bash
git clone https://github.com/[YOUR-USERNAME]/community-hero.git
cd community-hero
```

Install dependencies:
```bash
npm install
```

### 3. Database Setup
Run the SQL migration scripts in the **Supabase SQL Editor**:
1. Run [add_admin.sql](file:///e:/community-hero/supabase/add_admin.sql) to set up admin columns and policies.
2. Run [add_volunteers_signatures.sql](file:///e:/community-hero/supabase/add_volunteers_signatures.sql) to provision volunteers, petitions, and counters.

### 4. Environment Variables
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-google-maps-api-key
GEMINI_API_KEY=your-gemini-api-key

NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 5. Run the Application
Start the development server:
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.
