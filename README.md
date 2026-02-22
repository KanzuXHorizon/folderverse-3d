<img width="1876" height="1013" alt="image" src="https://github.com/user-attachments/assets/97b07b07-c66c-4bc4-872c-e628cc554e88" />
#idk xd
# Folderverse 3D Enterprise

An enterprise-grade 3D file system visualization engine built with Next.js, TypeScript, and React Three Fiber.

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

### Core Features
- **3D Visualization**: GPU-accelerated rendering with InstancedMesh (supports 10,000+ nodes)
- **Tidy Tree Layout**: Reingold-Tilford algorithm for aesthetically pleasing tree layouts
- **2.5D Layout**: X/Y from tidy-tree, Z = depth for clear depth perception
- **Clustering**: Automatic clustering for directories with >50 children
- **LOD System**: Level-of-detail management for performance optimization
- **Progressive Disclosure**: Render depth <= N, expand to load deeper

### File System Support
- **Local Workspace**: File System Access API with webkitdirectory fallback
- **Git Repositories**: Reserved for future implementation
- **Smart Excludes**: Respects .gitignore + custom patterns
- **Chunked Reading**: Efficient large file handling

### Preview Engine
- **Markdown**: Sanitized rendering with GFM support
- **Code**: Syntax highlighting for 15+ languages
- **Images**: Zoom, pan, rotate controls
- **Text**: Virtualized scrolling for large files
- **Binary**: Metadata display with download option

### UI/UX
- **Search**: Cmd/Ctrl+K with real-time filtering
- **Inspector**: Detailed node information panel
- **Settings**: Depth, excludes, performance modes
- **Focus Mode**: Dim unrelated nodes for clarity
- **Keyboard Navigation**: Full keyboard accessibility

## Architecture

```
folderverse/
├── app/                      # Next.js App Router
│   ├── folderverse/page.tsx  # Main application
│   ├── api/git/             # Git API routes (reserved)
│   ├── api/preview/         # Preview API routes (reserved)
│   └── layout.tsx           # Root layout
├── components/
│   ├── 3d/                  # Three.js/R3F components
│   │   ├── GraphScene.tsx   # Main 3D scene
│   │   ├── Nodes.tsx        # Instanced node mesh
│   │   ├── Edges.tsx        # Connection lines
│   │   └── Labels.tsx       # HTML labels
│   ├── ui/                  # UI components
│   └── preview-renderers/   # File preview components
├── engine/
│   ├── data/                # Data adapters
│   │   ├── adapters/        # Local/Git adapters
│   │   └── ignore/          # Gitignore parser
│   ├── layout/              # Layout engines
│   │   ├── tidyTree.ts      # Reingold-Tilford
│   │   ├── clustering.ts    # Node clustering
│   │   └── lod.ts           # LOD management
│   └── preview/             # Preview engine
├── store/                   # Zustand stores
├── types/                   # TypeScript definitions
└── tests/                   # Playwright tests
```

## Quick Start

### Prerequisites
- Node.js 18+
- Chrome/Edge/Opera (for File System Access API)

### Installation

```bash
# Clone repository
git clone <repo-url>
cd folderverse

# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000
```

### Production Build

```bash
# Build
npm run build

# Start
npm start
```

## Usage

### Local Folder
1. Click "Select Folder" button
2. Choose a directory from your file system
3. The 3D visualization will render automatically

### Navigation
- **Mouse**: Click to select, drag to rotate, scroll to zoom
- **Keyboard**: 
  - `Cmd/Ctrl + K`: Search
  - `↑↓←→`: Navigate
  - `Enter`: Expand/collapse
  - `Esc`: Close panels

### Settings
- **Max Depth**: Control initial render depth (1-10)
- **Respect .gitignore**: Toggle gitignore parsing
- **Performance Mode**: Reduce effects for large directories
- **Focus Mode**: Dim unrelated nodes when focusing

## Configuration

### Environment Variables
```env
# Optional: Git token for private repos (future)
GIT_TOKEN=your_token_here
```

### Custom Exclude Patterns
Add glob patterns in Settings panel:
- `*.log` - Exclude all log files
- `temp/` - Exclude temp directories
- `**/*.min.js` - Exclude minified JS

## Development

### Running Tests
```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e
```

### Project Structure Guidelines
- **Components**: Functional components with hooks
- **Stores**: Zustand for state management
- **Engines**: Pure functions for algorithms
- **Types**: Strict TypeScript throughout

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 14 |
| Language | TypeScript 5 |
| 3D | Three.js + R3F |
| State | Zustand |
| Styling | Tailwind CSS |
| UI | Radix UI |
| Testing | Playwright |

## Browser Support

| Browser | Support |
|---------|---------|
| Chrome 86+ | ✅ Full |
| Edge 86+ | ✅ Full |
| Opera 72+ | ✅ Full |
| Firefox | ⚠️ Fallback only |
| Safari | ⚠️ Fallback only |

## Roadmap

### Implemented
- ✅ Local file system browsing
- ✅ Tidy tree layout
- ✅ Clustering for large directories
- ✅ LOD system
- ✅ Search & filter
- ✅ File preview (basic)

### Planned
- 🚧 Git repository support
- 🚧 Server-side rendering
- 🚧 Collaborative features
- 🚧 Advanced visualizations

## License

MIT License - see LICENSE file for details.

## Contributing

Contributions welcome! Please read CONTRIBUTING.md first.

## Credits

Built by the Folderverse Team with ❤️
