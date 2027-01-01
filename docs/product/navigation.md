# Navigation

State: Agreed  
Delivery: Built

## Purpose

GoBrennas is used mostly on phones. Navigation keeps every section one tap
away and lets focused content slide in without losing the user's place.

## Behavior

### Sections

- Tabs along the bottom of the screen lead to the Library, the Planner,
  Shopping, and the Profile, in that order. The Profile tab shows the user's
  avatar.
- In dev mode, large screens also have a Pantry Admin tab, between Shopping and
  the Profile. It leads to [Pantry Item Admin](pantry-item-admin.md).
- The tab for the section the current page belongs to is marked.
- Each section's page has a header that stays at the top as the page
  scrolls, holding the section's title and controls.
- Beside the title, the header shows the most pressing of three things: an
  icon while the device is offline; else an offer to sign in again when the
  login has expired; else an offer to update when a new version of the app
  is waiting. Updating sends any held changes, switches to the new version,
  and reloads. A taken offer shows a spinner, and if the page is still
  there six seconds later, or signing in fails, the page reloads.
- The Library header has a picker for the one plan recipes are sent to. The
  Planner and Shopping headers each have a picker for the plans they show. No
  picker shows with only one plan.
- A picker of several plans shows plan avatars in its field, in plan order,
  each toggling its plan: the selected plans, and recently toggled plans as
  rings. The latest plan toggled always shows. Short of four avatars, recently
  unselected plans fill the row, latest first, to four on large screens,
  three on medium, and two on small. Past three other selected plans, those
  overlap in a stack, after the latest plan toggled. Owned and shared plans
  follow this separately. The plan's name shows only beside a lone avatar.
  Pressing anywhere in the field but a toggle opens the picker. Recent toggles
  are forgotten when the picker leaves the screen.
- Logging out and installing the app are on the [Profile](profile.md) page.

### Screens

- A screen slides in from the right over the page it was opened from.
- Recipe detail and Add Recipe opened from the Library use screens over the
  Library. Opening either address directly shows its full-page fallback instead.
- Saving a new recipe replaces that focused screen with the new recipe detail.
  The completed editor is not left behind in history.
- The recipe editor's screen behavior is in [Recipes](recipes.md#edit-editor).
- Add From Photo opens the Photos screen over the Library. Once a photo is
  picked, the create editor takes its place, so Back from the editor returns
  to the Library.
- A recipe editor opens the Photos screen over itself. Picking a photo, or
  closing the screen, returns to the editor and its draft.
- Every way of closing a screen — its close button, a flick, tapping outside
  it, Escape, or Back — goes back one step in history.

## Not included

- Links to saved searches. Their page remains at its address.
- A light/dark toggle. The app follows the device's setting.
- Layouts that make particular use of larger screens.

## Open questions

- None.

## Related documents

- [Pantry Item Admin](pantry-item-admin.md)
- [Planner](planner.md)
- [Profile](profile.md)
- [Recipes](recipes.md)
