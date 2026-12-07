# View Transitions Demo: Presentation Guide

Use this guide for a roughly 7–9 minute walkthrough of [the lab](index.html). The main idea is that a normal DOM update becomes an animated change when the browser captures the before and after states.

## Prepare before recording

- Open the lab through your local development server or the published portfolio. Use the same origin for the homepage and lab so you can demonstrate navigation between them.
- Keep [styles.css](styles.css) and [demo.js](demo.js) open in your editor. Have [portfolio-navigation.css](../../css/portfolio-navigation.css) ready for the cross-document example.
- Confirm the status message reports that the View Transitions API is available.
- Start with **Enable transitions** checked and **Slow motion** unchecked.
- Leave reduced motion off for the initial demonstration, then enable or emulate it during the accessibility section.
- You can use DevTools to slow animations to 25% speed, as suggested in the assignment. If you do, leave the demo's Slow motion toggle off initially so the two slowdowns do not compound.

## 1. Show the problem and the result — about 1 minute

**On screen:** The card grid and its controls.

1. Uncheck **Enable transitions**.
2. Open **Design tokens**, then choose **Back to cards**.
3. Check **Enable transitions** and repeat with the same card.
4. Turn on **Slow motion** and repeat once more.

**Explain:**

> “Both versions make the same content update. Without the transition, the grid disappears and the detail panel appears instantly. With it, the selected card grows into the panel, which helps us follow the change.”

Point out that returning to the grid also morphs the panel back into the selected card. The three cards use the same interaction; their titles and detail content change, but the transition code is shared.

## 2. Explain the snapshot model — about 1 minute

**Code:** In [demo.js](demo.js), show `changeView()` and the call to `document.startViewTransition(applyUpdate)`.

Walk through these four steps:

1. The browser captures the old state, including the selected card.
2. It runs `applyUpdate()`, which performs the DOM update.
3. It captures the new state, including the detail panel.
4. It animates between the snapshots, then removes the transition overlay.

Show the card click handler's update callback:

```js
() => {
    grid.hidden = true;
    detail.hidden = false;
}
```

**Explain:**

> “The callback describes the final page state. I do not calculate the card's coordinates, clone it, or manually animate its width and height. The browser handles that from the snapshots.”

The `[hidden]` rule in [styles.css](styles.css) ensures the grid and detail panel stay hidden when requested, even though their normal layouts use `display: grid`.

## 3. Separate the root crossfade from the named morph — about 1½ minutes

**Code:** In [demo.js](demo.js), point to the two assignments of `'active-card'` inside `changeView()`.

Before the transition starts:

```js
from.style.viewTransitionName = 'active-card';
```

Inside `applyUpdate()`:

```js
from.style.viewTransitionName = '';
update();
to.style.viewTransitionName = 'active-card';
```

**Explain:**

> “Matching names tell the browser that these two elements represent the same thing across the update. The card owns the name in the old snapshot, and the detail panel owns it in the new snapshot. That gives us the position and size morph.”

Names must be unique among rendered elements in each snapshot. Naming every card `active-card` at once would cause a duplicate-name conflict and can skip the transition. This demo names only the selected element and clears both elements' inline names in `finally` after the transition finishes.

To demonstrate a root-only crossfade on the actual demo, temporarily add this rule in DevTools:

```css
.idea-card, .detail {
    view-transition-name: none !important;
}
```

Open and close a card with transitions enabled. The page now crossfades without the named card morph. Remove the temporary rule and repeat to restore the morph. This rule belongs only in the live demonstration; do not save it to the stylesheet.

**Explain:**

> “Wrapping the update gives us a full-page crossfade by default. Naming an element lets it animate separately from the rest of the page.”

## 4. Walk through the transition CSS — about 1 minute

**Code:** The first two numbered sections of [styles.css](styles.css).

| Rule | What to explain |
| --- | --- |
| `::view-transition-group(active-card)` | Controls the named group's timing. The browser supplies the position and size animation. The normal duration is `750ms`, with `ease-in-out` easing. |
| `.slow-motion::view-transition-group(active-card)` | Extends the morph to `2500ms`. `describeMode()` toggles the class on the root element when Slow motion is checked. |
| `::view-transition-old(root)` | Represents the old root snapshot. |
| `::view-transition-new(root)` | Represents the new root snapshot. Both root snapshots use a `250ms` duration here, retaining the browser's default fade animations. |

Describe the generated pseudo-element structure:

```text
::view-transition
└── ::view-transition-group(name)
    └── ::view-transition-image-pair(name)
        ├── ::view-transition-old(name)
        └── ::view-transition-new(name)
```

There is a group for the root and a separate group for `active-card`. These are browser-generated animation surfaces, so they do not appear as ordinary elements in the HTML source.

The remaining CSS handles layout, typography, colors, and responsive columns. The colored number panels make it easy to track which card becomes the detail panel.

## 5. Show fallback behavior and accessibility — about 1 minute

**Code:** `supported`, `changeView()`, and `describeMode()` in [demo.js](demo.js), then section 3 of [styles.css](styles.css).

- **Feature detection:** `typeof document.startViewTransition === 'function'` checks whether the same-document API exists. If it does not, `applyUpdate()` still runs directly.
- **Comparison control:** Unchecking Enable transitions also runs the update directly. This demonstrates the instant result, although it does not simulate an unsupported browser's feature detection.
- **Reduced motion:** The script checks `prefers-reduced-motion` and skips the API call when requested. The CSS media query also shortens group and snapshot animations to `0.01ms`.
- **Focus:** Opening a card moves focus to the detail heading. Returning moves focus back to the selected card. Escape also returns to the grid.
- **Repeated clicks and cleanup:** `busy` prevents overlapping card transitions. `transition.finished` lets the script wait before clearing names and accepting another interaction. The catch path still applies the content update if animation fails.

**On screen:** Enable or emulate reduced motion, then open a card. Point out the instant update and the changed status message. Restore the preference afterward.

You can also use Tab and Enter to open a card, then Escape to return. The card controls are native buttons.

## 6. Compare same-document and cross-document transitions — about 1 minute

**On screen:** Follow **Back to portfolio**, then open the lab again from Unit 6. Turn off any DevTools slowdown first if needed.

**Explain:**

> “Opening a card changes the current document using JavaScript. Following this portfolio link loads another HTML document. That second case uses a different entry point: both pages opt in through CSS.”

**Code:** The opening rule in [portfolio-navigation.css](../../css/portfolio-navigation.css):

```css
@view-transition {
    navigation: auto;
    types: portfolio-navigation;
}
```

Both the homepage and lab load this stylesheet. The `portfolio-navigation` type scopes the page-slide styles, keeping them separate from the card interaction. Entering the lab slides the new page in from the right; returning home reverses the direction. The stylesheet targets the root snapshots and supplies slide keyframes.

Cross-document support is separate from same-document support. This project also includes [portfolio-navigation.js](../../js/portfolio-navigation.js), which provides an animated full-navigation fallback when native cross-document transitions are unavailable. A visible page slide alone therefore does not prove that the native cross-document API ran. The fallback animates the outgoing body, follows the link, and uses a short-lived session-storage marker for the incoming animation.

The card's Enable transitions checkbox controls only the card demo. Page navigation has its own rules, and reduced motion disables its animation as well.

## 7. Finish with the three ideas to remember — about 30 seconds

> “Start with a normal DOM update. Wrap it in `startViewTransition()` with feature detection. Give matching elements one unique name to connect their before and after states, and respect reduced motion.”

If time permits, open a different card to show that the same logic works for every item.

## What each visible part covers

| Demo part | Purpose |
| --- | --- |
| Design tokens card | Sample content about reusable design decisions; demonstrates the shared card-to-detail transition. |
| Grid systems card | Sample content about layout; the grid changes from three columns to one below `48rem`. |
| Meaningful motion card | Connects the visible morph to its purpose and shows a timing rule in its detail code sample. |
| Enable transitions | Compares the instant DOM update with the animated update. |
| Slow motion | Makes the named morph easier to observe by extending its duration. |
| Support message | Reports API availability, reduced motion, comparison mode, and morph duration. |
| Detail panel and Back to cards | Demonstrate matching names between different elements and the reverse transition. |
| “One update. Two snapshots.” section | Provides an on-page recap of capture, update, animation, and fallback. |
| Back to portfolio link | Demonstrates navigation between documents, with native transition styles and a JavaScript fallback. |

## Quick code reference

| Concept from the assignment | Where to point |
| --- | --- |
| Minimal wrapper and feature detection | [demo.js](demo.js): `supported` and `changeView()` |
| DOM update callback | [demo.js](demo.js): card click handler and `showCards()` |
| Dynamic names and uniqueness | [demo.js](demo.js): `from.style.viewTransitionName`, `to.style.viewTransitionName`, and `finally` |
| Named morph timing and slow motion | [styles.css](styles.css): section 1 |
| Old and new root snapshots | [styles.css](styles.css): section 2 |
| Reduced motion | [styles.css](styles.css): section 3; [demo.js](demo.js): `reducedMotion` checks |
| Cross-document opt-in and custom slide animations | [portfolio-navigation.css](../../css/portfolio-navigation.css) |
| Full-navigation animation fallback | [portfolio-navigation.js](../../js/portfolio-navigation.js) |
| Semantic buttons, hidden views, and focusable heading | [index.html](index.html): `.idea-card`, `#detail`, and `#detail-title` |
