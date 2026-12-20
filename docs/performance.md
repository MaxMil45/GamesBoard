# Performance Measurements

## Automated 720p result

The Playwright smoke flow was measured in a 1280x720 browser:

- Initial library/footer layout height: 636px body height
- Footer bottom: approximately 664px
- Each of the seven game start loops completed in the browser smoke run
- The Odd One In 16-face view fit in 564px at 720p

These are desktop-browser measurements, not smart-TV hardware benchmarks.

## Efficiency notes

- The TV interface uses direct DOM updates, SVG/CSS artwork and no continuous rendering loop.
- Controller updates use state polling only on state changes in the relay.
- The relay is a standard-library Python process with no cloud or database dependency.
- All game assets and the primary interface are local.
- Reduced-motion, low-power and text/contrast modes are persisted locally.

## Required hardware measurements

Before claiming television performance, measure first-content paint, interaction latency and frame stability on:

- A 720p smart-TV browser
- A 1080p HDMI laptop
- A 4K display
- A low-cost phone controller
- A USB/offline launch
