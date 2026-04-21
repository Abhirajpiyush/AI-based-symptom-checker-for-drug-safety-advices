# AI Health Advisor - Standalone Version

A React + TypeScript + Tailwind CSS application for symptom checking and drug safety information.

## Getting Started

### Prerequisites
- Node.js 18+ installed
- npm or pnpm package manager

### Installation

1. Navigate to the standalone directory:
```bash
cd standalone
```

2. Install dependencies:
```bash
npm install
# or
pnpm install
```

### Running the App

Start the development server:
```bash
npm run dev
# or
pnpm dev
```

The app will be available at `http://localhost:5173`

### Building for Production

```bash
npm run build
# or
pnpm build
```

The built files will be in the `dist` folder.

### Preview Production Build

```bash
npm run preview
# or
pnpm preview
```

## Features

- Chat-based interface for symptom reporting
- Drug safety information and interaction warnings
- Color-coded safety levels (safe, caution, warning, danger)
- Searchable chat history
- Mock data for demonstration (can be replaced with real API)

## Medical Disclaimer

This tool provides general information only and is not a substitute for professional medical advice. Always consult a healthcare provider before starting or stopping any medication.

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Lucide React (icons)
