# Animation Lab: Houses From Outside

Interactive Three.js scene with a road, office buildings, cottages, trees, clouds, a medium mountain range, orbiting directional light, and road camera glide.

## Run Locally
Use a local server (e.g., VS Code **Live Server**) instead of opening `index.html` directly:
1. Clone the repository: `git clone <your-repo-url>`
2. Open the folder in VS Code and click **Go Live** (or run `python -m http.server 5500`).

## Main Files to Edit
- `main.js` — camera, fog, trees, clouds, mountains, lighting orbit, road camera, and UI events.
- `glbLoader.js` — `.glb` loading, scaling, and cottage texture modes (`original`, `brick`, `plaster`).
- `index.html` — HUD and toggle buttons.
- `assets/` — `.glb` models and textures.