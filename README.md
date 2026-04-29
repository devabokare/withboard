# Collaborative Whiteboard - Frontend

A real-time collaborative whiteboard application frontend built with React and Fabric.js.

## Features

- **Drawing Tools**: Pen, shapes, text, sticky notes, eraser, image upload
- **Infinite Canvas**: Zoom and pan functionality
- **Multi-user Presence**: Live cursor tracking (requires backend)
- **Undo/Redo**: Full history management
- **Layer Management**: Object grouping and layering
- **Export**: PNG/PDF export functionality

## Tech Stack

- React 18 with TypeScript
- Fabric.js for canvas rendering
- TailwindCSS for styling
- Redux Toolkit for state management
- Socket.io Client for real-time communication

## Quick Start

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation

1. Clone the repository
2. Install dependencies
```bash
npm install
```

3. Start the development server
```bash
npm run dev
```

The application will be available at: http://localhost:5173

## Project Structure

```
whiteboard-frontend/
├── src/                  # React application source
├── public/               # Static assets
├── index.html            # Entry point
├── tailwind.config.js    # Tailwind configuration
└── vite.config.ts        # Vite configuration
```

## License

MIT License
