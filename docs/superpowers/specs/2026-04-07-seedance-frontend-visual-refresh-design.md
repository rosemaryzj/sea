# Seedance Frontend Visual Refresh Design

## Goal

Refine the existing Seedance SPA from a functional prototype into a more polished, restrained product surface with a light premium feel.

## Confirmed Direction

- overall tone: simple but more premium
- login: centered floating modal, visually independent from the canvas
- main composer: wider and lower, closer to the official horizontal workbench layout
- results: more official-like gallery feel rather than a plain utility list
- texture: use light frosted-glass treatment on structural containers only

## Design Decisions

### 1. Page composition
- keep the single-page architecture and current backend wiring intact
- reduce visual clutter by treating the page as three large layers:
  - floating top bar
  - hero + composer workbench
  - media-first results gallery
- preserve the current interaction model so this remains a styling/structure refactor, not a product rewrite

### 2. Frosted glass usage
- only apply blur to shell-level surfaces:
  - top bar
  - login modal card
  - parameter drawer shell
  - composer outer shell
- keep editable surfaces, text areas, and video areas mostly solid so readability remains high
- avoid large translucent panels stacked on each other to prevent the page looking noisy or cheap

### 3. Composer redesign
- reshape the composer into a horizontal workbench with:
  - compact upload strip at the top
  - broad prompt region in the middle
  - tidy bottom action rail for estimate + generate action
- visually separate the outer shell and inner editor plane so the card reads as one intentional product surface
- reduce tile size and border weight so uploads become supporting controls rather than dominant blocks

### 4. Login modal redesign
- center the modal with a soft backdrop and compact card width
- group title, helper copy, field, and confirm action into a tight rhythm
- remove the current impression that the modal is sitting inside the composer by making its backdrop and elevation more distinct

### 5. Results redesign
- keep the data flow and regenerate behavior
- shift finished cards toward a gallery style:
  - larger media presentation
  - softer metadata tags
  - lighter footer action
- keep processing cards as skeletons, but make them match the finished card proportions

### 6. Constraints
- keep React + Vite + PrimeReact
- keep current tests and backend integration path
- do not introduce routing or additional feature scope
