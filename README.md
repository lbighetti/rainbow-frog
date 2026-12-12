# Frog barfing a rainbow

Art as code: a cartoon frog drawn in SVG, animated with CSS keyframes (no JS, no image generation).

- `frog-rainbow.svg`: standalone, open in a browser to see the animation
- `frog.dc.html`: the canvas artboard source (Claude design canvas)
- `frog-arena.dc.html`: chunky arena-style variant (static)

Live canvas: https://claude.ai/artifact/87HhCdYXmQ9reZ9wqg8Q7R

Tricks used:
- rainbow = 6 parallel offset curves, drawn/drained with `stroke-dasharray` + `stroke-dashoffset` on `pathLength="1"`
- breathing = `scale` on a group anchored at the feet (`transform-box: fill-box; transform-origin: 50% 100%`)
- mouth = closed smile line swapped with an open mouth scaled from the top during the spit
- puddle = concentric ellipses scaled from the centre with a small overshoot
