# Floating components in the system design panel

Users can move the legend out of the way to read a connection without moving the diagram.
Every new floating window in the system design panel must support the same interaction.
This applies to windows that stay open over the diagram. Nodes, the docked sidebar and
temporary menus anchored to a button have their own interactions.

## Moving a window

- **Mouse or touch.** Press and hold the title or any non-interactive part of the window,
  drag, then release to leave it in place. Keep the original grab point under the pointer.
  Stop moving on release or cancellation. Show a grab cursor when idle and a grabbing
  cursor while dragging.
- **Keyboard.** Make the window focusable and give it an accessible name. When the window
  has focus, each arrow key moves it 16 CSS pixels in that direction. Escape closes a
  dismissible window.
- **Controls.** Buttons, links, inputs and other interactive content keep their usual
  behavior. Using them must not start a drag. Moving a window must not pan the diagram,
  move a node or change the selection.

## Resizing a window

Drag a side to adjust width, the top or bottom to adjust height, or a corner to
adjust both. The opposite edge stays fixed. The window stays within the diagram.
The minimum size is 220 × 150 CSS pixels, or the starting dimension if smaller.
A collapsed window allows horizontal resizing only. Expanding restores its previous
height. Hiding and reopening a mounted window preserves the chosen size.

## Collapsing a window

Every window starts expanded. The chevron beside the close button hides only the body.
The title bar stays visible and movable. Press the same button again to reveal the
content. Enter and Space also activate the focused button. Each window tracks its own
expanded state and keeps its content mounted while collapsed. Expanding near the bottom
edge moves the window up as needed to keep it inside the diagram.

## Position and available space

Measure position from the top-left of the diagram's visible area. Panning or zooming the
graph leaves the window in place. Keep the area outside the window available for diagram
interactions.

Keep the whole window inside the diagram with 14 px margins and 60 px reserved at the top for the layout reset button.
Reapply the bounds when the viewport changes or the sidebar moves, resizes, opens or closes.
If space is tight, constrain the window and allow its content to scroll so the title and
close control stay reachable.

Each window remembers its own position when hidden and reopened while the page remains
mounted. Reloading the page may restore the initial position. The legend starts in the
upper-right corner.

## Adding a window

Render [FloatingWindow](../packages/web/src/FloatingWindow.tsx) directly inside
`.workspace`, alongside `Canvas`. Keep the component mounted and change `visible`
to preserve its position. Let the parent control visibility so the settings menu
and the close button stay in sync.

```tsx
import { FloatingWindow } from './FloatingWindow.tsx';

// Inside the workspace, with showNotes managed by the parent.
<FloatingWindow
  title="Notas"
  visible={showNotes}
  onClose={() => setShowNotes(false)}
  width={320}
  initialPosition={{ x: 0, y: 0 }}
>
  <p>{notes}</p>
</FloatingWindow>
```

The default width is 278 CSS pixels. Without `initialPosition`, the window starts at
the upper right. Coordinates are relative to the top left of the inset area. Give
simultaneous windows distinct starting positions. The title doubles as the accessible
name unless you pass `ariaLabel`. Native controls and focusable children keep their
input behavior. Mark custom drag-sensitive content with `data-no-drag`.

Keep shared window styling in [FloatingWindow.css](../packages/web/src/FloatingWindow.css).
See [Legend.tsx](../packages/web/src/Legend.tsx) for a content-only example.

## Verification for new components

1. Drag from an off-center point to each edge and release. Check that the window stays
   inside the diagram and stops following the pointer.
2. Focus the window with Tab, move it with the arrow keys and operate its controls.
3. Pan and zoom the diagram, then move and resize the sidebar on the left, right and bottom.
   Check that the window remains reachable.
4. Close and reopen the window. Check that its position is restored within the available
   space and that moving it leaves other windows in place.
