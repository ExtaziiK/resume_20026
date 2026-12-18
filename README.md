# Kader Mehri: an interactive 3D space portfolio

Pilot a small low-poly spaceship through a dark miniature galaxy, with only stars and satellites between the planets. Each of its eight planets holds one chapter of my resume: who I am, AI & automation, cloud, DevOps, engineering, career, education and contact. The planets' names, in big letters, turn slowly round each one, and the chase camera sits well back, so the galaxy plays like a tiny game.

**Live site:** https://extaziik.github.io/resume_20026/

You don't have to fly anywhere to read it. **Resume** in the top bar (or **Read the resume instead** on the intro screen) opens a plain, printable version, and **Download resume** (**Resume PDF** on phones) downloads the original PDF.

## The planets

| # | Planet | What it holds |
|---|--------|---------------|
| 01 | Identity | Name, role, focus areas, location and profile summary |
| 02 | AI & Automation | The current role (Design Support Engineer, AI/Automation Solutions), AI & automation skills and Microsoft tools |
| 03 | Cloud | Multi-cloud highlights (AWS, Azure, GCP, Kubernetes) and the AWS certification |
| 04 | DevOps | CI/CD and cloud-migration highlights; Kubernetes, Terraform, Ansible, GitHub CI/CD, Linux / Windows Server, Python / Bash |
| 05 | Engineering | Troubleshooting, incident management and monitoring; databases, web servers, ticketing tools |
| 06 | Career | Every role, newest first, kept in step with an interactive four-station 3D timeline |
| 07 | Education | Master's and Bachelor's degrees, AWS Solutions Architect certification, languages, interests |
| 08 | Contact | Email, phone, LinkedIn, and the resume download |

Every planet is a small world with its own colour, chosen so that no two look alike, and its own living landscape: Identity is an ocean world under drifting clouds, AI & Automation a crystal world with glowing pools of energy, Cloud a turquoise archipelago, DevOps a volcanic forge with rivers of lava and rising embers, Engineering a land of forests and lakes, Career a golden desert with oases, Education an ice world under falling snow, and Contact a pink coral reef. Their seas move: waves roll, foam comes and goes along the shores, lava flows, energy ripples and ice glints.

Landing on a planet opens its chapter in an information panel, headed by a small animated illustration in the planet's colour: the three fields orbiting the profile, a chip ticking off automated tasks, clouds syncing with servers, the DevOps loop, a live monitoring chart, the career path (which follows the role you open), a graduation cap and certificate, and a paper plane circling an envelope.

## Controls

| Action | Keyboard & mouse | Touch |
|--------|------------------|-------|
| Fly | `W A S D` or the arrow keys | Virtual joystick |
| Boost | `Space` (hold) | **BOOST** button (hold) |
| Land on the nearby planet | `E` | **Land on …** button |
| Back to the galaxy | `Esc` or **Back to galaxy** | **Back** |
| Galaxy map | `M` | **Map** in the top-bar menu |
| Guided tour | `T` | **Guided tour** in the top-bar menu |
| Look around | Drag with the mouse; wheel to zoom | Drag |

Three one-line tips appear on the first flight; replay them from the **?** controls card or the galaxy map settings. The **Guided tour** flies the ship from planet to planet on autopilot. It waits for you at each stop, and you can skip ahead or take back control at any time. Keys are read by physical position, so AZERTY keyboards work too.

## Accessibility and fallbacks

- All professional text is HTML (the panels and the classic resume), never text baked into the 3D scene, so it can be read, selected, translated and read aloud by screen readers. The only words drawn in 3D are the planet names on their rings, and those names also appear in the HTML (galaxy map, landing button, panel headings).
- English and French versions of the interface and the resume.
- Respects `prefers-reduced-motion`; motion can also be reduced from the galaxy map settings. Reduced motion also stills the panel illustrations, which are decorative and hidden from screen readers.
- Graphics quality drops automatically on slow devices and can be switched manually.
- Without WebGL 2, or if the 3D scene fails, the site shows the classic resume instead.

## Content

All professional information comes from the resume PDF in [`public/CV_Abdelkadir_Mehri.pdf`](public/CV_Abdelkadir_Mehri.pdf) (the original, in French). It is stored as structured data in [`src/data/resume.ts`](src/data/resume.ts), with English and French text for every entry. To update the site, edit that file and replace the PDF. Interface copy is in [`src/data/ui.ts`](src/data/ui.ts), planet names, layout and landscapes (height bands, sea level and liquid) are in [`src/data/planets.ts`](src/data/planets.ts), and the eight planet colours are in [`src/data/palette.ts`](src/data/palette.ts).

## Tech

React 19, TypeScript, Three.js through React Three Fiber and Drei, postprocessing (bloom, vignette, tone mapping), GSAP for the cinematic sequences, Zustand for state and Tailwind CSS 4, built with Vite.

- Instanced meshes for surface details and route markers, point clouds for the stars, and a sky baked once into a cube map.
- Each planet's sea is one low-poly sphere with a small shader: waves, shore foam, flowing lava, energy ripples and ice glints all run on the GPU, slowed down with reduced motion.
- Simple sphere collisions with the planets, their larger structures and the sun, plus an autopilot that plans its route around them.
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
  three/     3D scene: spaceship, planets, sky, sun, satellites, effects, camera rig
  ui/        HTML overlays: top bar, HUD, minimap, planet panels and their SVG illustrations, galaxy map, tutorial, classic resume
public/      resume PDF, photo, favicon
```
