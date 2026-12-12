# Sky Parkour 3D

Mobile + PC 3D parkour game (Three.js, no build step).

## Features
- Third-person hero with run, jump, double jump, slide, coyote time and jump buffering
- 10 levels (auto-generated, harder each level), floating platforms, moving platforms
- Spinning hazards: jump over low bars, slide under high bars
- Coins, score, time bonus, fall penalty, checkpoints, finish gate
- Menu, level select, pause, settings (sound, camera speed, graphics), help, saved progress and best times
- Touch joystick + Jump/Slide buttons, keyboard + mouse on PC

## Run locally
    python3 -m http.server 8000   # then open http://localhost:8000

## Publish on GitHub
1. Create a new public repository.
2. Upload ALL files from this folder (including `.github`, `src`, `.nojekyll`).
3. Settings > Pages > Source = "GitHub Actions" (or "Deploy from a branch" > main > /root).
4. Wait ~1 minute (Actions tab). Your game: https://USERNAME.github.io/REPO/

## Edit
- Difficulty/level design: `src/levels.js`
- Physics, speed, jump height: `src/main.js` (SPEED, JUMP, GRAV)
- Sounds: `src/audio.js`, colors/UI: `style.css`
