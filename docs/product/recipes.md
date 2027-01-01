# Recipes

State: Draft  
Delivery: Partly built

## Purpose

Recipes live in the Library. A person can add one there, then see its detail
without leaving the Library behind.

## Behavior

### Cook This

State: Agreed  
Delivery: Built

- Profile offers a draggable Cook This link at `/profile#cook-this`. Drag it
  to the browser's bookmarks bar, or copy its link address into a bookmark.
- Development installations label the bookmark DEV Cook This. With an HTTP
  API, installation is disabled until a sign-in token is available. Each use
  requests the importer with a fresh timestamp to avoid a cached script.
- On a recipe website, the bookmark opens the import overlay, which offers
  automatic extraction, manual grabbing, photo selection, review, and import.
- Successful import links to the new recipe's detail and editor. A stale
  bookmark links to Profile, to be replaced.
- The bookmark uses the installation's app and API addresses and the current
  sign-in credential when available. It is private to the account; signing in
  and reinstalling replaces a stale credential. The importer runs in the recipe
  website's page, where other scripts can read the embedded credential. A
  website's browser policies may prevent the overlay from loading.

### Library and detail

- The Library header offers a way to add a recipe beside the plan picker: a
  split button. Its main part, a plus named Add Recipe, opens the create
  editor. Its menu offers Add Recipe and Add From Photo; see
  [Importing from a photo](#importing-from-a-photo).
- Add Recipe opens the create editor as a focused screen over the Library.
- After a successful create, the new recipe detail replaces the editor over the
  Library.
- Selecting recipe detail from the Library opens it over the Library. Direct
  detail and editor addresses use full-page fallbacks.
- Each Library card has a button named for the active plan. It adds one batch
  directly to that plan without a dialog, one add at a time, with a
  toast confirming the destination on success, and a toast reporting failure.
  Scaling remains available in recipe detail and the planner.
  Long plan names are truncated. When the active plan is view only, the button
  is disabled and explains "This plan is view only" on hover or focus.
- The Library header's plan picker lists view-only plans, dimmed and marked
  "This plan is view only", and doesn't let them be chosen.
- Each Library card has a favorite toggle beside Edit. Its bookmark is filled
  when selected. Saving disables the toggle; a failed save keeps the previous
  state and reports an error so the person can try again.
- Library cards show the most recent recorded cooking day, or “Never cooked”
  when there is no completed cooking history. The day reads “today” or
  “yesterday”; else as a weekday and date within about three months; else as
  a numeric date.
- Library card Edit and View buttons include the recipe title in their
  accessible names. The end of the recipe list, including an empty search,
  displays “fin.” intentionally.
- On an owned recipe without a photo, the Library card's placeholder accepts a
  dropped image or opens a file picker when pressed. It uses the editor's image
  validation, resizing, and upload flow, and saves immediately with centered
  focus. The saved photo replaces the placeholder without opening the editor.
  Progress appears in the placeholder; errors leave it available to try again.
  Existing photos and other people's recipes do not offer this shortcut.
- A Library card's photo opens the recipe, like its title. The photo link is
  pointer-only: it is not a tab stop and is hidden from screen readers, since
  the title already links there. The default image shown for a recipe without
  a photo does nothing when pressed.

### Reading a library recipe

State: Agreed — library recipe view scope.

Delivery: Built

- Library recipe detail is for reading, adding to a plan, editing, and deleting
  the saved recipe, and for reviewing its [cook history](#cook-history). Scaling and cooking belong to planned recipes.
- Recipe information appears in a compact strip above the content. Unknown
  information is omitted; zero time and calories remain visible.
- Ingredients and directions sit side by side on wider screens and stack on
  narrow screens. The photo sits above the ingredients at the same width, while
  directions start at the top of the right column. Recognized ingredients display
  their saved quantity, unit, ingredient name, and preparation. Quantity, unit,
  and ingredient use Morsel's text treatment, without interactive controls.
  Quantities show as fractions (see
  [Text conventions](ingredient-recognition.md#text-conventions-and-saving)).
  Unrecognized rows retain their original wording. No recognition requests are needed to read the recipe.
- Directions are [formatted text](#formatted-text). Missing ingredients or
  directions are identified explicitly. Owned and borrowed sections appear in
  saved order, each with its own heading, ingredients, and directions.
- Recipes used as ingredients follow the sections, each once, with its own
  heading, information, ingredients, and directions. Recipes and sections
  nested within them appear the same way, in one flat list. The headings are
  not links.
- Each section's and nested recipe's heading toggles it between showing its
  content and showing only its heading and the divider above. Sections start
  expanded; nested recipes, including their sections, start collapsed.
- Source URLs using HTTP or HTTPS open in a new tab. Other saved source text is
  displayed as text.
- A sticky action bar keeps send to plan and Close visible while reading, in
  both the drawer and full-page view. Recipe content doesn't show through it. On phones, actions sit below the recipe
  title.
  Closing the drawer returns to the previous view; closing the full page returns
  to the Library.
- Send to plan is a split button. Its main part is named for the active plan
  and adds the recipe to it, like a Library card's button, including its
  view-only behavior. Its menu, Choose a plan, lists owned plans apart from
  shared ones; view-only plans are dimmed, marked "This plan is view only", and
  can't be chosen. Choosing a plan adds the recipe to it once, without changing
  the active plan. The menu stays available when the active plan is view only.
- The shared batch chooser beside the detail's send button offers ¼×, ½×, 1×,
  and 2×, starting at 1×. Selecting a multiplier applies the choice immediately;
  sending still requires pressing the active plan or choosing a destination.
- Adding scales the saved recipe quantities, prevents repeated clicks while
  pending, confirms the destination on success, and allows retry after
  failure.
- The owner can open More recipe actions for Edit recipe and a separated Delete
  recipe action. Other people see neither action. Deletion uses the confirmation
  and recovery behavior below and returns to the Library on success.
- Duplicate and Copy to my library open the copy workflow below.
- Anyone viewing the recipe can choose Share recipe. It hands the recipe's
  [share link](#shared-recipes) to the device's share sheet; dismissing the
  sheet does nothing more. Without a share sheet, or if it fails, a dialog
  shows the link, selected, with Close and Copy & Close. A toast confirms a
  copy, which closes the dialog, or reports one that fails, which leaves it
  open.
- Opening a planned recipe in the planner remains focused on editing that
  occurrence. Its Cook view provides the readable recipe and cooking actions;
  see [Cooking](planner.md#cooking).

### Formatted text

Directions and notes, wherever they show, are formatted as Markdown
(CommonMark). Editors show the text as typed and say nothing about
formatting.

- A blank line separates paragraphs. A single line break within a paragraph
  reads as a space; a line ending in two spaces or `\` keeps its break.
- Headings, emphasis, lists, block quotes, links, and fenced code blocks
  format as written. Every fenced code block, `diff` included, shows its
  lines preformatted, with no highlighting.
- A top-level numbered list labels each item "Step 1", "Step 2", and so on,
  counting from Step 1 whatever number the list starts at. A numbered list
  nested in a step keeps ordinary numbers.
- Strikethrough, tables, task lists, and bare web addresses are not
  formatted; `~` always shows as typed.
- HTML in the text shows as typed and is never interpreted.

### Cook history

State: Agreed — [BFS-52](https://linear.app/go-brennas/issue/BFS-52).

Delivery: Built

- A library recipe that has been cooked shows a closed summary at the bottom
  of its detail, after everything in the recipe. It counts completed cooks
  only: “Cooked once yesterday”, “Last cooked yesterday, and once before”,
  or “Last cooked Sat, Nov 14, and 73 times before”. The day reads as on
  Library cards. A recipe never cooked shows nothing, even if it was planned
  and deleted.
- Opening the summary lists the ten most recent records, cooked or deleted,
  newest first. Each shows who, whether it was cooked or deleted, and the
  day, then its rating and notes. Load more lists ten more while there are
  more. Closing and opening it again keeps what is listed.
- If the records can't be loaded, the summary says so and offers Retry. If
  loading more fails, the records already listed stay, and it says so; Load
  more tries again.
- A person can change the rating and notes of their own records only. Other
  people's show read-only; an unrated one shows no stars.
- A rating is one to five stars. It can be changed but not cleared. A failed
  save keeps the previous rating and says so.
- Notes are [formatted text](#formatted-text). Edit notes opens them with
  Save and Cancel. A failed save keeps the draft open, says so, and
  allows retry; Cancel drops the draft. Either way, focus returns to Edit
  notes.
- When a planned recipe is marked cooked or deleted, by this person or by
  someone sharing the plan, its cook history and Library card are refreshed
  the next time they are shown.
- Shared recipe pages show no cook history.

### Shared recipes

State: Agreed — [BFS-134](https://linear.app/go-brennas/issue/BFS-134/shared-recipes).

Delivery: Built

- A share link, `/share/recipe/:slug/:secret/:id`, shows the recipe to anyone
  who has it, without signing in. The slug only labels the link.
- The shared recipe reads like the full-page library recipe: title and owner
  in a sticky bar, then information, photo, ingredients, directions,
  sections, and recipes used as ingredients. It has no actions, no Close, and
  no section navigation.
- A signed-in person who opens a share link goes to the recipe in their
  Library instead.
- A share link with a wrong secret, or for a recipe that no longer exists,
  shows the site's not-found page.

### Copying a recipe

State: Agreed — [BFS-36](https://linear.app/go-brennas/issue/BFS-36).

Delivery: Built

- A saved recipe offers Duplicate to its owner and Copy to my library to other
  viewers. Both open the existing editor with a complete draft of the source.
  Opening a non-owned recipe's edit URL also opens this copy flow.
- An owned recipe's editor offers Save as copy using the current draft, including
  unsaved changes. Copying always creates a new recipe owned by the viewer and
  leaves the source unchanged. The title is retained unless the viewer changes it.
- Owned sections become independent, editable sections of the copy, preserving
  their content and labels. Borrowed sections and ingredient references retain
  their original targets, including references to sections owned by the source;
  copying does not redirect those references to the new sections.
- Copying uses the saved library recipe, not a planned occurrence's quantities,
  notes, or ingredient edits.
- An unchanged photo is copied with its original focus, and an uploaded
  replacement is used instead. A discarded photo is left out of the copy, and
  the source keeps it. A change to only the photo's focus is not copied.
- Copying reuses the editor's validation, upload, pending, and failure behavior.
  A failed save preserves the draft and allows retry; repeated submissions while
  pending are blocked. A missing or unchanged returned recipe ID is a failure.
- Cancel returns to the source recipe without saving. A successful copy refreshes
  library and label data and returns to the Library list. A “Copy saved to your
  library” toast offers Open copy; opening it shows the new recipe and dismisses
  the toast. Ordinary edits still return to the edited recipe.

### Create editor

- The create editor lets a person save a new recipe or cancel.
- Save recipe and Cancel sit beside Add Recipe in the sticky header and remain
  visible while the form scrolls, in both the drawer and the full-page editor.
- Title is required; whitespace alone does not count. Save recipe stays disabled
  until the title contains non-whitespace text. Directions are optional.
- It also offers optional Source URL, Yield, Total cook time, and Calories per
  serving fields, in that order between Title and Directions.
- Title is the first field and spans the full editor width. Below it, two equal
  columns place Photo, Labels, and Ingredients on the left, and Source URL,
  Yield, Total cook time, Calories per serving, and Directions on the right.
  Narrow editors stack the left column before the right column.
- Yield is a positive whole number. Calories per serving is a non-negative
  whole number. A blank value means it is unknown; zero remains valid for
  Calories per serving.
- Total cook time accepts a bare number of minutes or familiar hour-and-minute
  text, such as `80`, `80 min`, `1h 20m`, `1 hr 20 min`, or `1 hour, 20
  minutes`. It may be zero; a blank value means it is unknown. Decimal values,
  seconds, duplicate units, unrecognized text, and clock notation such as
  `1:20` are not accepted.
- Source URL is optional. Its surrounding whitespace is removed when saved;
  its format is not validated.
- An invalid save explains every invalid field, does not create a recipe, and
  moves focus to the first invalid field in form order. After a save attempt,
  editing a field rechecks its error; the error clears when the value is valid.
- Ingredients are optional raw text rows before Directions. Rows can be added,
  removed, or reordered with the up/down controls.
- In wider editors, directions sit to the right of ingredients, both for the
  recipe and each owned section. Narrow editors stack them vertically.
- Directions fields grow with their text, up to 32rem or 60% of the viewport
  height, whichever is smaller. Longer text scrolls within the field.
- Enter in an ingredient or its row's plus button inserts and focuses a new row
  immediately after it.
  Backspace or Delete on a blank row removes it and focuses the previous row,
  or the next row when the first is removed. Removing the last row leaves a
  fresh blank input ready to use.
- Pasting multiple lines replaces the selection, preserves surrounding text,
  and creates one row per nonblank line. Focus moves to the last pasted row.
- New or edited blank ingredient rows are omitted when saving. Untouched saved
  rows are preserved, even if their raw text is blank. Populated rows preserve
  their raw text and order; ingredient recognition is not required.
- Editing or focusing an ingredient runs recognition after a brief pause and
  shows a labeled preview. Saving includes current recognized details when
  available and preserves raw text when recognition is pending or fails. See
  [ingredient recognition](ingredient-recognition.md) for text conventions and
  request behavior.
- Canceling create returns to the Library without creating a recipe.

### Recipe labels

- The create editor offers optional recipe-level labels in a multi-select field.
  Labels sit with the recipe metadata above ingredients and directions,
  keeping them easy to reach when the recipe text is long.
  Selected labels appear as removable tags inside the field. Open the field to
  search existing labels, then select with the pointer or arrow keys and Enter.
  The menu stays open to choose several labels; selected options have checkmarks
  and can be selected again to remove them. Escape closes the menu.
- For a new name, select the Create suggestion with the pointer or arrow keys and
  Enter. Typing alone does not add a label. Clear recipe labels removes all
  selected labels.
- Label names are trimmed, and runs of `/` become a single `-`, as the API
  does. The Create suggestion previews the resulting name.
- Blank labels are ignored. Names are compared without regard to case after
  normalization, so the same label cannot be added twice. Selecting an existing
  label preserves its spelling.
- Added labels can be removed with their remove button or by focusing a label
  and pressing Delete or Backspace. Removing the last label returns focus to
  the label field.
- The editor explains loading, empty, no-match, and duplicate states. If
  suggestions cannot load, retry is available and free-form labels can still
  be added. Labels are retained after a failed recipe save, and their controls
  are disabled while saving.
- Added labels persist through recipe creation. Successful creation invalidates
  the cached label suggestions so subsequent editors can discover new labels.
- Section labels can't be edited, but are kept when editing and copying
  recipes.

### Photos in recipe creation

- The Photo field sits below Title, above Labels and Ingredients in the left column.
  Choose photo opens a file picker; dropping a file selects it as well.
- Selection first decodes and, if needed, resizes the image, then shows a local
  preview and starts a direct browser upload to scratch storage. JPEG, PNG,
  WebP, GIF, and AVIF files
  are supported if the browser can decode them. Invalid or unreadable images
  produce a field error. Any failure during preparation preserves the current
  photo, upload, preview, and focus, without offering Retry for the rejected file.
  Saving pauses while a replacement is being prepared; after rejection, the
  previous photo’s save readiness is restored. A newer selection or Discard
  cancels pending preparation.
- Images at least 1 MiB are resized in the browser toward a size below 1 MiB.
  Resized images become JPEGs; transparency
  is flattened onto white and animation is not preserved. Resizing attempts are
  bounded and report an error if the target cannot be reached.
- Preparation shows a pending status; upload progress reflects bytes sent.
  Sending all bytes does not mean success until storage confirms the upload.
- The rest of the draft remains editable during upload. Saving is blocked while
  a selected photo is uploading or has an error. Retry requests a fresh upload
  URL without requiring the person to select their file again. Retry reuses the
  prepared image and clears any stale selection error.
- Clicking or dragging on the image sets its focus. Arrow keys adjust focus by
  one percentage point, Shift-arrow by ten, and Enter/Space resets it to center.
  A compact narrow crop preview sits beside the focus image and updates as focus
  changes. Cards and detail pages use the
  same saved focus; exact cropping varies with the image container and screen.
- Once a replacement is prepared, it cancels the previous upload and resets focus
  to center. Late results from a canceled attempt cannot replace the current selection.
  Discard photo clears this unsaved selection and allows saving without a photo.
- Saving includes the completed upload's scratch filename and focus. If recipe
  saving fails, the selected file and focus remain available, but uploading must
  be retried because the API may already have consumed the scratch file.
- Canceling aborts active work and releases local preview resources.
  Discarding a selection does not delete an already-uploaded scratch file.
- Editing uses the same photo controls with the saved photo as the starting
  point. Focus changes alone do not upload a file. A replacement is uploaded
  the same way; Discard replacement restores the saved photo and focus.
- Discard photo on a saved photo removes it when the recipe is saved. Until
  then, the field says so, and Restore photo brings back the saved photo and
  focus. Canceling keeps the photo. Choosing a new photo after discarding the
  saved one is a replacement, and discarding that restores the saved photo.
- Removing the photo and saving the recipe succeed or fail together. A failed
  save keeps the removal, so saving again retries it.

### Importing from a photo

State: Agreed — [BFS-38](https://linear.app/go-brennas/issue/BFS-38).

Delivery: Built

- A recipe's text can be pulled from a photo of it, such as a page of a
  cookbook. Importing only fills the ordinary draft, for a new recipe or a
  saved one. Nothing is saved until Save recipe, through the same validation.
- Add From Photo opens the Photos screen over the Library. The create and
  edit editors each have a Photos control in their header, which opens the
  same screen over the editor.
- The Photos screen has a control to choose or drop photos, several at a
  time, above the person's photos, newest first.
- A chosen photo is prepared, uploaded, and then read for text; its tile says
  which. The photo field's image types are accepted. A photo that is not a
  JPEG or PNG becomes a JPEG, and a large one is reduced as a recipe photo
  is.
- An upload that fails says why and offers Retry, from the same file, and
  Dismiss. Closing the Photos screen drops photos still uploading. Photos
  already being read carry on, and are there the next time it opens.
- A photo whose text has been read can be picked. One that couldn't be read
  says why, and offers Retry when it can be read again. Any photo can be
  deleted, after a confirmation, which removes the photo and its text.
- Photos stay until deleted. Saving a recipe leaves the photo it came from.
- Opened from the Library, the Photos screen picks for the person: once every
  photo just chosen has uploaded and the first has been read, the create
  editor takes the screen's place, on that first photo. The others wait in
  the Photos screen. If the first fails, the screen stays. A photo that was
  already there is never picked this way.
- Opened from an editor, the Photos screen waits for a photo to be picked,
  even one just added. Picking closes it and shows the photo above the form's
  fields. Opening, picking, and closing leave the draft as it was.
- The photo shows a box on each line of text found on it, with a Selected
  text box and three actions beside it, or below it in a narrow editor.
  Rotate left and Rotate right turn the photo a quarter at a time.
- Dragging on the photo selects every line the rectangle touches, in place of
  what was selected. A tap selects the line under it, or nothing when there
  is none. Lines are selected by pointer only.
- Selected text is in reading order for the photo as it's turned: columns
  left to right, lines top to bottom. It can be corrected by hand; a change
  of selection, or a turn, replaces it.
- Set Title replaces the title with the text, on one line. Add Ingredients
  adds an ingredient for each nonblank line, filling a blank last row first,
  and each is recognized. Add Directions adds the text as a paragraph of its
  own. Words set in capitals are rewritten: as a title, in lower case for
  ingredients, and as sentences for directions.
- Lines whose text has been sent are drawn apart from the rest.
- The photo stays above the form until its Close photo button is pressed,
  which leaves the draft and the photo as they are. Deleting the photo, there
  or in the Photos screen, closes it too and leaves the draft.
- An editor opened on a photo still being read says so, and shows its lines
  once they're read. One opened on a photo that couldn't be read says why,
  with Retry when it can be read again, and Delete photo.
- A section's ingredients and directions can't be sent to. Zooming the photo
  is [BFS-128](https://linear.app/go-brennas/issue/BFS-128).

### Editing saved recipes

- The owner can open Edit recipe from the detail view or use the library edit
  action. Direct edit links open the copy workflow for other users. The API
  enforces ownership on update.
- Editing loads a complete fresh recipe and uses the same form as creation.
  Loading and load failures have dedicated feedback and retry. Background data
  changes do not replace the draft while the person is editing.
- Save updates the existing recipe, refreshes cached detail/library data, and
  returns to its detail view. Cancel returns without saving. Failed saves keep
  the draft available for correction or retry.
- Untouched ingredient text retains its saved quantity, unit, food reference,
  and preparation, even if recognition runs when the row receives focus. Editing
  the row releases those saved values and uses normal recognition behavior.
- Owned sections retain their identity and are editable. Borrowed sections
  are shown as described under [Borrowed sections](#borrowed-sections), remain
  references on save, and may be removed from this recipe without modifying
  their source. An owned section that appears more than once is edited only at
  its first occurrence, and its other occurrences are shown as borrowed.
- Section labels are kept, with no controls to edit them.
- Changing one field preserves unrelated fields, including zero values, nullable
  fields, and stored cook-time precision. A section still used by an ordinary
  ingredient cannot be removed until that reference is removed; this avoids the
  API update-ordering concern tracked in [BFS-96](https://linear.app/go-brennas/issue/BFS-96).

### Deleting saved recipes

- Only the owner sees Delete recipe, in the detail action menu and at the bottom
  of the edit form, separate from Save. The API enforces ownership on deletion.
- Delete opens a confirmation naming the saved recipe. Cancel receives initial
  focus; Cancel or Escape closes the dialog and returns focus to More recipe
  actions in detail, or Delete recipe in the editor, without changing the draft.
- Confirming sends one deletion request. While it is pending, confirmation and
  cancellation are disabled. Failure keeps the draft and cached recipe intact,
  shows an error in the dialog, and allows retry or cancellation.
- Success returns to the Library and refreshes cached recipe, label, and plan
  data so the deleted recipe disappears without a hard reload.
- Planned items remain. The API removes their recipe links and may copy
  directions into empty notes. What happens to the photo and owned sections
  is up to the API.

### Owned sections

State: Agreed — frontend scope of [BFS-24](https://linear.app/go-brennas/issue/BFS-24).

- Add section appends an expanded section below the main recipe fields and
  focuses its title. Its menu offers New Blank Section, which does the same,
  and Add From Library ([Borrowed sections](#borrowed-sections)). A recipe may
  contain multiple owned sections.
- Each section has a required title, optional directions, and the same ingredient
  editor as the recipe. Paste, recognition, suggestions, and row controls work
  within that section; all rows share the editor's recognition request limit.
- Section ingredient inputs, row actions, and recognition feedback include the
  section number in their accessible names so they can be distinguished from
  the recipe's main ingredients and other sections.
- Blank section titles prevent saving. Errors appear beside the fields and
  focus moves to the first invalid field on submission. The recipe's Save button
  remains available once its own title is entered so section errors can be shown.
- Removing a section with a blank title, blank directions, and only blank
  ingredient rows removes it immediately. Whitespace alone counts as blank.
  Sections with content open “Remove this section?” with Cancel and Remove
  section actions. Cancel keeps the section intact. Removal changes only the
  draft and focuses Add section; saving applies the change.
- New sections are saved as owned sections of the recipe. Their titles,
  directions, ingredient order, and recognized details are kept; blank
  ingredient rows are omitted.
- Suggestions don't exclude the recipe being edited or its owned sections,
  and saving doesn't reject an ingredient referring to them
  ([BFS-97](https://linear.app/go-brennas/issue/BFS-97)).

### Borrowed sections

State: Agreed — [BFS-139](https://linear.app/go-brennas/issue/BFS-139).

Delivery: Built

- A recipe can borrow a section another recipe owns. Add From Library, in the
  Add section menu, opens a search of the person's own sections below the
  button. Each result names the section and its recipe, as “Vinaigrette (of
  Green salad)”. Recipes used whole, rather than one of their sections, are
  not listed.
- The search lists sections as soon as it opens, before anything is typed.
  Typing searches again once it pauses. From the first keystroke until the
  results reflect the typed text, the search says it is searching and keeps
  the previous results in view.
- Up to ten results are listed. When more match, the search says so and
  suggests typing more; it doesn't page.
- The search tells having no sections apart from having none that match. A
  failed search says so and offers Retry.
- Nothing is left out: sections already on the recipe, and the recipe's own
  sections, can be borrowed.
- Picking a result appends it as a section and closes the search. Escape
  closes it without borrowing. Either way, focus returns to the Add section
  menu button. Borrowing two sections takes two trips through the menu.
- A borrowed section is shown in full and read-only: its name, the recipe it
  is borrowed from (“of this recipe” when that is the recipe being edited),
  its ingredients, and its directions. Its only control is Remove section.
  Its content is loaded when it isn't already at hand, with loading and
  retryable error feedback.
- Borrowed sections are saved as references to their source, and are kept
  as references when editing and copying the recipe. An ingredient row can
  also refer to another recipe's section.

### Saving

- While a save is pending, the editor communicates progress and disables its
  fields and actions.
- A failed create or edit save leaves the editor open with the entered values,
  explains that the person can try again, and makes retry available.
- Editing any field after a failed save clears the failure alert. A successful
  create opens the new recipe detail over the Library.

### Edit editor

- The edit editor replaces recipe detail when that detail is already a
  focused screen. Edit chosen from the Library opens the editor over the
  Library.
- Saving or canceling edit replaces the editor with recipe detail, so the editor
  is not left in history. Canceling shows the unchanged detail.

## Open questions

- What happens when a person dismisses an editor with unsaved changes?

## Related documents

- [Navigation](navigation.md)
- [Ingredient recognition](ingredient-recognition.md)
