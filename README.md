# 🎮 SHADOW REALM

> **"The monsters don't live in shadow. We do."**

A fast-paced, immersive **first-person zombie shooter** where the undead are *stronger in daylight*. You are **Dr. Elena Vasquez**, a former biotech researcher and reservist marksman, fighting through a sun-drenched coastal town to stop a horrifying outbreak before it evolves past the point of no return.

## 🌅 The Story

The Solaris Serum was meant to cure degenerative disease using photosynthetic gene therapy. Instead, it mutated the population of **Marisol Bay** into **Sunwalkers**—zombies that are *stronger in bright daylight*, their veins glowing with chlorophyll-green light.

You return 72 hours after the outbreak to find the eerie beauty of a summer morning perverted by horror: laundry still flapping on lines, ice cream trucks playing looping jingles, sprinklers watering empty lawns—all under the shambling footsteps of the dead. Your mission is to reach the Solaris research greenhouse campus, retrieve the original serum stabilizer, and synthesize a counter-agent before the Sunwalkers evolve beyond salvation.

The "Shadow Realm" is the cruel irony: the shadows that remain of humanity, hiding from the sun while the dead walk in it.

---

## ✨ Features

### 🎯 Core Gameplay
- **Shadow Tactics Mechanic**: Sunwalkers move 30% slower in shadows. Master the darkness to survive.
- **Dynamic Combat**: Raycast-based hitscan weapons with recoil, reload mechanics, and tactical ammo management
- **Stamina System**: Sprint for 6 seconds, then recover. Manage your energy in intense encounters.
- **Environmental Kills**: Shoot fire hydrants to knock down enemies, destroy hanging signs, collapse structures
- **Shade Grenades**: Deploy smoke canisters that create temporary shadow zones to debuff enemies

### 🏘️ Level 1: Marisol Bay — Sunlit Streets
- **Objective**: Restore power by activating 3 generators, ring the church bell, and survive the resulting horde wave
- **Mechanics**: 
  - Generator interactions (hold E for 3 seconds)
  - Bell-triggered 90-second horde defense in the church plaza
  - Destructible props and environmental hazards
  - Ammo scavenging from police cruisers and National Guard crates
- **Enemies**: Shamblers (slow, vulnerable in shadow), Sprinters (fast, athletic), Bloaters (exploding sacs)
- **Atmosphere**: Mediterranean coastal town at 10 AM with harsh shadows, palm trees, glittering ocean

### 🌿 Level 2: Solaris Greenhouse Campus — Garden of the Dead
- **Objective**: Recover 3 serum stabilizer canisters from separate greenhouse wings, defend the synthesizer for 3 minutes, then defeat the **Verdant Patriarch** boss
- **Mechanics**:
  - Canister recovery (3 scattered across the campus)
  - Synthesizer defense with enemy priority-targeting AI
  - Sunbeam reflector puzzles (rotate parabolic dishes to burn vine barriers)
  - Destructible glass (reshape the battlefield dynamically)
  - Crawler ambushes in maintenance tunnels (flashlight attachment auto-activates)
  - **3-Phase Boss Fight**:
    - **Phase 1**: Patriarch charges and slams; dodge and shoot exposed sac clusters
    - **Phase 2**: Summons vine walls and spawned enemies; use reflector dishes to burn armor plating
    - **Phase 3**: Enraged sprint phase in flooded koi garden; water slows him; focus fire on glowing heart core
- **Enemies**: Shamblers, Sprinters, Crawlers (ceiling ambushers), Pollen Screamers (summon reinforcements), Verdant Patriarch (2500 HP boss)
- **Atmosphere**: Soaring glass greenhouse domes, caustic light patterns, overgrown botanical gardens, automated misting systems

### 🎮 Visual & Audio
- **Bright & Sunny Aesthetic**: Full-day lighting with crisp shadows, atmospheric haze, and selective bloom on zombie veins
- **Volumetric Lighting**: God rays streaming through greenhouse glass, light shafts cutting through foliage
- **Procedural Audio**: Gunshots, reloads, growls, explosions, and ambient music—no external audio files needed
- **Procedural Particles**: Dust clouds, blood splatters, glass shards, spore clouds, pollen drifts
- **Dynamic HUD**: Crosshair, hitmarkers, health/stamina bars, ammo counter, minimap, wave timer, boss health bar

---

## 🚀 Quick Start

### Prerequisites
- A modern web browser (Chrome, Firefox, Edge, Safari)
- Python 3 or Node.js (for running a local HTTP server)

### Running Locally

1. **Clone or download the project**:
   ```bash
   cd game
   ```

2. **Start a local HTTP server**:
   ```bash
   # Python 3
   python3 -m http.server 8000
   
   # Or Node.js (http-server)
   npx http-server -p 8000
   ```

3. **Open in your browser**:
   ```
   http://localhost:8000
   ```

4. **Click "BEGIN OUTBREAK"** to start the game.

> **Note**: The game must be served over HTTP (not `file://`) due to ES modules and asset fetching requirements.

---

## 🎯 Controls

| Action | Key |
|--------|-----|
| **Move Forward** | `W` |
| **Move Backward** | `S` |
| **Strafe Left** | `A` |
| **Strafe Right** | `D` |
| **Sprint** | `SHIFT` (hold) |
| **Jump** | `SPACE` |
| **Crouch** | `C` (toggle) |
| **Look Around** | Mouse (pointer lock) |
| **Fire Weapon** | Left Click |
| **Reload** | `R` |
| **Switch to Pistol** | `1` |
| **Switch to M4 Carbine** | `2` |
| **Switch to Combat Shotgun** | `3` |
| **Interact (Generator/Canister)** | `E` (hold) |
| **Throw Shade Grenade** | `G` |

---

## 📋 Level Guide

### Level 1: Marisol Bay — Sunlit Streets

**Objective**: Restore power and survive the horde

1. **Explore the town** and locate 3 power generators (red indicator lights)
2. **Activate each generator** by holding `E` for 3 seconds near it (you'll be interrupted if hit)
3. **Ring the church bell** to trigger the horde wave
4. **Survive 90 seconds** of intense combat in the church plaza
5. **Escape through the cemetery gate** to complete the level

**Tips**:
- Sunwalkers move 30% slower in shadows—use buildings and street shadows tactically
- Shoot fire hydrants to knock down clustered enemies
- Destroy hanging signs to crush zombies below
- Scavenge ammo from police cruisers and National Guard crates
- Headshots deal 2.5× damage

---

### Level 2: Solaris Greenhouse Campus — Garden of the Dead

**Objective**: Recover canisters, defend the synthesizer, defeat the boss

1. **Recover 3 serum stabilizer canisters** from different greenhouse wings:
   - Tropical Dome (west wing)
   - Hydroponics Hall (east wing)
   - Seed Vault (north section)
2. **Reach the atrium synthesizer** in the center and begin the counter-agent brew
3. **Defend the synthesizer for 3 minutes** while enemies spawn in waves
   - Use the auto-turret pickup (found in security office, 200 rounds)
   - Rotate reflector dishes to burn vine barriers and expose weak points
   - Break greenhouse glass panels to reshape shadow layouts
4. **Defeat the Verdant Patriarch** (3-phase boss):
   - **Phase 1**: Dodge his charges and slams; shoot glowing sac clusters
   - **Phase 2**: Burn his armor plating with sunbeam reflectors; manage spawned enemies
   - **Phase 3**: Chase him into the flooded koi garden; water slows him; focus fire on his glowing heart core
5. **Deploy the counter-agent** to end the outbreak

**Tips**:
- Crawlers in maintenance tunnels are fast and deadly—use the shotgun
- Pollen Screamers telegraph their scream with an inhale rattle—prioritize them instantly
- Dynamically destroying glass changes the shadow layout—use this to your advantage
- The Patriarch's weak points are marked with orange emissive material
- In Phase 3, the water in the koi garden slows both you and the boss—use it for positioning

---

## 🛠️ Tech Stack

- **Engine**: [Three.js](https://threejs.org/) r160+ (WebGL 2.0)
- **Physics**: [Cannon-ES](https://github.com/pmndrs/cannon-es) (deterministic character controller, fast broadphase)
- **Audio**: Procedural WebAudio synthesis (Howler.js compatible)
- **Animation**: Three.js AnimationMixer with cross-fade blending
- **Post-Processing**: Custom shader effects (volumetric fog, light shafts, bloom)
- **State Management**: Finite State Machine per entity (player, enemies, level)
- **Build**: ES Modules (native browser imports, no bundler required)

### Shaders
- **Glow Shader**: Pulsing chlorophyll-vein glow with fresnel rim (driven by sunlight exposure)
- **Fog Shader**: Volumetric ground fog with hash-noise and height falloff
- **Light Shaft Material**: Billboarded additive cones for volumetric light beams

---

## 📦 Asset Credits

Shadow Realm uses procedurally generated fallback geometry for all assets. The asset manifest (`assets/manifest.json`) tracks intended Sketchfab models for future integration:

- **Zombie Character Models**: Intended for rigged, animated Sunwalker variants (Shambler, Sprinter, Crawler, Pollen Screamer, Verdant Patriarch)
- **Environment Assets**: Mediterranean town buildings, church, greenhouse structures, botanical garden plants
- **Weapon Models**: Assault rifle (M4), combat shotgun, pistol
- **Props**: Fire hydrants, diesel generators, police cars, laboratory equipment, satellite dish reflectors, auto-turrets, vines

All placeholder models use Three.js primitive geometries (boxes, cylinders, spheres, cones, capsules) with appropriate materials and colors to preserve gameplay and visual intent.

**License**: Assets sourced from Sketchfab are licensed under Creative Commons (CC Attribution, CC Attribution-NonCommercial-ShareAlike). See `assets/manifest.json` for individual asset licenses.

---

## 🌐 Deployment

### GitHub Pages

1. **Create a GitHub repository** for the project (e.g., `shadow-realm`)

2. **Push the code**:
   ```bash
   git add .
   git commit -m "Initial Shadow Realm commit"
   git push origin main
   ```

3. **Enable GitHub Pages**:
   - Go to repository **Settings** → **Pages**
   - Set **Source** to `main` branch, `/root` directory
   - Click **Save**

4. **Access your game**:
   ```
   https://yourusername.github.io/shadow-realm
   ```

### Vercel / Netlify

1. **Connect your GitHub repository** to Vercel or Netlify
2. **Configure build settings**:
   - Build command: (leave empty—no build needed)
   - Publish directory: `game`
3. **Deploy** and your game is live

### Self-Hosted

1. **Upload the `game/` directory** to your web server
2. **Ensure HTTPS** is enabled (required for pointer lock API)
3. **Serve** the `game/index.html` as the entry point

---

## 📸 Screenshots

> **Placeholder**: Screenshots showcase the bright, sun-drenched aesthetic of Marisol Bay and the lush greenhouse campus. Enemy encounters, HUD elements, and boss fight phases will be documented here.

---

## 🐛 Known Issues & Roadmap

### Current Status
- **Level 1**: Fully implemented (generators, bell wave, environmental kills)
- **Level 2**: Fully implemented (canisters, synthesizer defense, 3-phase boss)
- **Assets**: Procedural fallbacks active; Sketchfab integration ready for real models

### Future Enhancements
- High-quality 3D models from Sketchfab
- Additional enemy types and boss variants
- Difficulty settings (Easy, Normal, Hard, Nightmare)
- Leaderboard integration
- Accessibility options (colorblind mode, audio cues, remappable controls)
- Mobile/gamepad support

---

## 🔧 Development

### Project Structure
```
game/
├── index.html                    # Entry point with HUD DOM
├── style.css                     # Full styling (HUD, menus, vignette)
├── src/
│   ├── main.js                   # Bootstrap & game loop
│   ├── engine/
│   │   ├── GameEngine.js         # Scene, camera, renderer, shake
│   │   ├── InputManager.js       # Keyboard/mouse/pointer-lock
│   │   ├── PhysicsWorld.js       # Cannon-ES world & helpers
│   │   ├── AssetLoader.js        # GLTFLoader + procedural fallbacks
│   │   ├── AudioManager.js       # WebAudio synthesis
│   │   └── ParticleSystem.js     # Ambient & burst particles
│   ├── player/
│   │   ├── PlayerController.js   # FPS movement, weapons, look
│   │   └── PlayerStats.js        # Health, stamina, inventory
│   ├── enemies/
│   │   ├── EnemyBase.js          # AI FSM, collision, animation
│   │   └── EnemyTypes.js         # Shambler, Sprinter, Crawler, etc.
│   ├── levels/
│   │   ├── LevelBase.js          # Base class (scene, physics, effects)
│   │   ├── Level1.js             # Marisol Bay
│   │   └── Level2.js             # Solaris Greenhouse
│   ├── shaders/
│   │   ├── FogShader.glsl        # Volumetric fog
│   │   ├── GlowShader.glsl       # Zombie vein glow
│   │   └── ShaderLib.js          # Runtime shader compilation
│   └── utils/
│       ├── MathUtils.js          # Helpers (clamp, damp, RNG)
│       └── DebugHelper.js        # F3 stats overlay
└── README.md                     # This file
```

### Running Tests

Debug overlay (press `F3` in-game):
- FPS counter
- Draw call count
- Active entity count
- Physics body count
- Current shadow volumes

---

## 📞 Support & Feedback

For bugs, feature requests, or feedback:
1. Check the [GitHub Issues](https://github.com/yourusername/shadow-realm/issues)
2. Submit a detailed report with steps to reproduce
3. Include screenshots or videos if applicable

---

## 📜 License

Shadow Realm is released under the **MIT License**. See LICENSE file for details.

**Asset Credits**: Individual Sketchfab assets are licensed under Creative Commons (CC Attribution, CC Attribution-NonCommercial-ShareAlike). Refer to `assets/manifest.json` for specific licenses.

---

## 🎬 Credits

**Game Design & Programming**: [Your Studio Name]  
**Narrative**: Dr. Elena Vasquez's story of survival against the Sunwalker outbreak  
**Audio**: Procedurally generated via WebAudio synthesis  
**Assets**: Sketchfab community (with procedural fallbacks)

---

**"The sun keeps shining on the dead. But shadows are where we survive."**

*Shadow Realm © 2024. All rights reserved.*
