# Pantry Item Admin

State: Agreed  
Delivery: Built

## Purpose

Pantry items are shared by everyone, and made as recipes are written, so they
pick up duplicates, misspellings, and gaps. The Pantry Item Admin page is where
developers find and fix them.

## Behavior

### Who sees it

- Only developers can open the page. To anyone else signed in, it doesn't
  exist. Someone signed out is asked to sign in.

### Finding items

- Items are listed in a table, a page at a time. A page has as many items as
  fit the window when it opens, and at least five.
- Searching lists the items with any of the words typed in their name, a
  synonym, or a label. It starts once typing stops.
- Items are sorted by name, until another column is chosen. Duplicates and uses
  sort from the most first.
- Each item shows how many likely duplicates it has. Pressing that lists the
  item with its duplicates, and highlights the item.
- A menu chooses which columns show: the item's id, synonyms, labels, store
  order, likely duplicates, first use, and uses. Name always shows. The choice
  lasts until the page is left.
- Changing the search, sort, or page clears the selected items.
- The footer tells which items are listed, and the total only on the last page.

### Changing items

- Names, synonyms, and labels are edited from their cells. Enter, Tab, and
  pressing elsewhere save. Escape and Cancel leave things as they were.
- Synonyms are edited as text, separated by commas.
- Renaming an item keeps its old name as a synonym. A name can't be blank.
- An edited item stays where it is in the list, even if it would now sort
  elsewhere.
- Pressing a row's checkbox, or a blank part of the row, selects it. Pressing
  another with Shift held selects every row between them too.
- Two or more selected items can be combined into one. Recipes and plans that
  used any of them use the one that's left. This can't be undone, so the page
  asks first.
- An item nothing uses can be deleted, once confirmed.

### Uses

- An item's uses are listed by recipe, from everyone's libraries: the recipe's
  owner, its name, and the lines using the item. Up to 20 recipes are listed,
  then how many more uses there are.

### Failures

- A change that fails says so where it was made, which stays open to try again.
- If items can't be loaded, the page says so and offers to try again. Items
  already listed stay.

## Not included

- Changing an item's store order.
- Selecting items across pages.
- Layouts for small screens. The table scrolls sideways there.

## Open questions

- None.

## Related documents

- [Navigation](navigation.md)
- [Domain model](../domain/model.md)
