# Slide Navigation Behavior

Every HTML session deck (`RavTech-SessionN-*.html`) must use the same navigation model. Two non-negotiable rules:

1. **One key press = one full slide.** The arrow keys move whole slides, with **every `.fragment` on the destination slide revealed at once.** Never step through fragments one click at a time.
2. **Mouse clicks never navigate.** Clicking the slide area does nothing. Only the keyboard advances the deck.

These exist so the presenter sees a complete slide on each press and can't accidentally skip ahead by clicking. Decks still use `.fragment` for authoring structure, but at runtime all fragments on the current slide are always shown.

## Canonical implementation

`next()`/`prev()` jump by slide and set the fragment index `fi` to the destination slide's full fragment count. Init shows the starting slide fully. There is **no** `stage` click handler.

```js
function next(){ if(si<slides.length-1){si++;fi=frags().length;render();} }
function prev(){ if(si>0){si--;fi=frags().length;render();} }
function goto(i){ si=Math.max(0,Math.min(slides.length-1,i)); fi=slides[si].querySelectorAll('.fragment').length; render(); }

// keydown handler navigates; NO stage.addEventListener('click', ...) for navigation
// init: reveal all fragments of the starting slide
fi=slides[si].querySelectorAll('.fragment').length; render();
```

`render()` keeps `f.classList.toggle('shown', i<fi)` — since `fi` is always the full count, every fragment shows. Keyboard shortcuts that don't navigate (N/O/F, Home/End) and the overview-thumbnail `goto()` jumps stay as-is.

When refining or building any deck, copy this exact logic from `RavTech-Session1-Foundations.html` rather than reintroducing fragment-by-fragment stepping or click-to-advance.
