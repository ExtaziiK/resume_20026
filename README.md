# Kader Mehri: an interactive 3D space portfolio

Pilot a small low-poly spaceship through a pastel miniature galaxy. Each of its eight planets holds one chapter of my resume: who I am, AI & automation, cloud, DevOps, engineering, career, education and contact.

**Live site:** https://extaziik.github.io/resume_20026/

You don't have to fly anywhere to read it. **Read the classic resume** (on the intro screen, in the *Explore* menu, or under any planet panel) opens a plain, printable version. **Resume** in the top bar downloads the original PDF.

## The planets

| # | Planet | What it holds |
|---|--------|---------------|
| 01 | Identity | Name, role, focus areas, location and profile summary |
| 02 | AI & Automation | Generative AI, Microsoft Copilot, Power Automate, Python and API automation, and how the work flows |
| 03 | Cloud | AWS, Azure and GCP environments, Kubernetes, AWS certification |
| 04 | DevOps | CI/CD pipelines, Terraform, Ansible, GitHub CI/CD, Linux / Windows Server |
| 05 | Engineering | Troubleshooting domains, incident management, monitoring, databases, web servers, ticketing tools |
| 06 | Career | An interactive four-station timeline with every responsibility listed in the resume |
| 07 | Education | Master's and Bachelor's degrees, AWS Solutions Architect certification, languages, interests |
| 08 | Contact | Email, phone, LinkedIn, and the resume download |

## Controls

| Action | Keyboard & mouse | Touch |
|--------|------------------|-------|
| Fly | `W A S D` or the arrow keys | Virtual joystick |
| Boost | `Space` (hold) | **BOOST** button (hold) |
| Land on the nearby planet | `E` | **EXPLORE** button |
| Back to the galaxy | `Esc` or **Back to galaxy** | **Back to galaxy** |
| Galaxy map | `M` | Map button in the top bar |
| Look around | Drag with the mouse; wheel to zoom | Drag |

A short tutorial runs on the first visit and can be replayed from the controls card or the galaxy map. **Guided** mode flies the ship from planet to planet on autopilot. It waits for you at each stop, and you can skip ahead or take back control at any time. Keys are read by physical position, so AZERTY keyboards work too.

## Accessibility and fallbacks

- All professional text is HTML (panels, labels, the classic resume), never text baked into the 3D scene, so it can be read, selected, translated and read aloud by screen readers.
- English and French versions of the interface and the resume.
- Respects `prefers-reduced-motion`; motion can also be reduced from the galaxy map settings.
- Graphics quality drops automatically on slow devices and can be switched manually.
- Without WebGL 2, or if the 3D scene fails, the site shows the classic resume instead.

## Content

All professional information comes from the resume PDF in [`public/CV_Abdelkadir_Mehri.pdf`](public/CV_Abdelkadir_Mehri.pdf) (the original, in French). It is stored as structured data in [`src/data/resume.ts`](src/data/resume.ts), with English and French text for every entry. To update the site, edit that file and replace the PDF. Interface copy is in [`src/data/ui.ts`](src/data/ui.ts), and planet names, colours and layout are in [`src/data/planets.ts`](src/data/planets.ts).

## Tech

React 19, TypeScript, Three.js through React Three Fiber and Drei, postprocessing (bloom, vignette, tone mapping), GSAP for the cinematic sequences, Zustand for state and Tailwind CSS 4, built with Vite.

- Instanced meshes for the asteroid belt, surface details and particles; the sky is baked once into a cube map.
- Simple sphere collisions with planets, asteroids and the sun, plus an autopilot that plans its route around the planets, the sun and the asteroid belt.
- Landing, take-off and launch are reversible GSAP timelines, so every sequence can be cancelled or skipped.
- When landed, the camera frames the planet in the part of the screen the information panel leaves free, so the ship is never hidden behind it.

## Development

Requires Node.js 20.19 or later (Vite 8).

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # outputs dist/
npm run preview    # serves dist/
```

The build uses relative paths (`base: './'`), so `dist/` works from any static host or sub-folder.

## Deployment

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and publishes the site with GitHub Pages on every push to `main`. Enable it once in **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Project structure

```
src/
  data/      resume content, planets, interface copy (EN/FR)
  state/     Zustand store and per-frame runtime objects
  systems/   flight physics, collisions, autopilot paths, cinematic director, camera framing
  three/     3D scene: spaceship, planets, sky, sun, asteroids, effects, camera rig
  ui/        HTML overlays: top bar, HUD, minimap, planet panels, galaxy map, tutorial, classic resume
public/      resume PDF, photo, favicon
```
