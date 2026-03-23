# Japan Population Dynamics 1950-2100 Documentation

## 1. Directory Structure

```
japan-population-pyramid_gemini/
├── doc/
│   └── README.md
├── src/
│   ├── app.js
│   ├── data.js
│   ├── index.html
│   └── summary.html
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
└── PROMPT.md
```

## 2. Library List

| Library | Version | Description |
|---------|---------|-------------|
| Orbitron (Google Fonts) | - | Futuristic font for HUD |
| Nginx | Alpine | Web server |

## 3. Container-level Data Flow

```mermaid
graph TD
    User([User]) -->|HTTP:8889| Nginx[Nginx Container]
    Nginx -->|Serves| StaticFiles[src/*.html, src/*.js]
    StaticFiles -->|Browser Execution| Canvas[Canvas API Rendering]
```

## 4. Module-level Data Flow

```mermaid
graph LR
    Data[data.js: POPULATION_DATA] -->|Interpolate/Metrics| App[app.js: Animation Loop]
    App -->|Update| HUD[DOM Elements]
    App -->|Draw| Canvas[Canvas Rendering Context]
    App -->|Manage| Particles[Particle System]
```

## 5. Particle State Transition

```mermaid
stateDiagram-v2
    [*] --> Idle: Wait for Click
    Idle --> Active: Click Overlay
    Active --> Moving: Year Progressing
    Moving --> Decaying: Year > 2025 & Pop Decreasing
    Decaying --> Dead: Life <= 0
    Dead --> [*]
    
    Moving --> Moving: Target X/Y Update
```
