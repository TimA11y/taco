# Taco Accessibility Scanner — Setup and Testing Guide

This guide explains how to download the Taco repository, load it as an unpacked browser extension in Chrome or Edge, and manually test it using the included fixture page. It covers what to do at each step and what result to expect, so you can confirm the extension is working correctly.

## 1. What Taco Does

Taco is a Manifest V3 browser extension that runs the axe-core accessibility engine against a web page. You can scan an entire page, or scope a scan to one part of the page using a CSS selector. Results appear as a list of violations grouped by severity, in both the toolbar popup and a dedicated DevTools panel. Clicking a violation in the results list scrolls to and focuses the affected element on the page.

## 2. Prerequisites

- Google Chrome or Microsoft Edge (any recent version).
- Optional: Git, if you want to clone the repository instead of downloading a ZIP file.

## 3. Download the Repository

### Option A: Clone with Git

Open a terminal and run:

```
git clone https://github.com/TimA11y/taco.git
```

This creates a folder named "taco" containing the project.

### Option B: Download a ZIP File

Go to the Taco repository on GitHub: <https://github.com/TimA11y/taco>

1. On the repository page, activate the green "Code" button.
2. Choose "Download ZIP".
3. Extract the downloaded ZIP file to a folder you can find easily, for example your Documents folder. Remember this folder's location — you will need to select it in the next section.

## 4. Load the Extension (Unpacked)

Chrome and Edge both support loading an extension directly from a folder on disk, without installing it from a web store. The extensions page is standard, accessible HTML, so this works well with a screen reader and keyboard navigation.

1. Open a new browser tab and navigate to `chrome://extensions` (Edge: `edge://extensions`).
2. Find the "Developer mode" toggle, usually near the top-right of the page, and turn it on. Once enabled, three new buttons appear: "Load unpacked", "Pack extension", and "Update".
3. Activate the "Load unpacked" button. This opens your operating system's folder picker dialog.
4. In the folder picker, navigate to and select the "taco" folder you downloaded or cloned in the previous section, then confirm (Select Folder / Open).
5. The extension now appears in your extensions list as "A11y Scanner (axe-core)".

**Expected result:** no errors are reported on the extensions page, and the extension's toolbar icon becomes available in the browser toolbar.

If you make future edits to the code, return to `chrome://extensions` and activate the "Reload" (circular arrow) button on the extension's card to pick up the changes.

## 5. About the Test Fixture Page

The repository includes a page built specifically for testing: `test/fixture.html`. It contains a handful of intentional, known accessibility violations, deliberately organized into two sections so you can also test scanning just part of a page.

- **Section A** (`id="section-a"`): an image with no alt text, a text input with no label, a link with no text, and a paragraph with low color contrast.
- **Section B** (`id="section-b"`): a button with no text, two buttons that incorrectly share the same id, and a div styled to look like a button but without real keyboard support.

To open the fixture page: in your browser, open `test/fixture.html` from inside the taco folder (for example, drag the file into a browser tab, or use File > Open File).

## 6. Testing the Toolbar Popup

With the fixture page open and active, activate the Taco toolbar icon to open the popup.

### Test 6.1: Whole-Page Scan

1. In the popup, confirm "Whole page" is selected under Scan scope (it is selected by default).
2. Activate the "Run scan" button.

**Expected result:** after a moment, a summary line appears (for example, "7 rule(s) violated, N element(s) affected"), followed by results grouped under headings for each severity level found (Critical, Serious, Moderate, Minor). You should see entries corresponding to all of the issues listed in Section 5 above, across both Section A and Section B.

### Test 6.2: Selector-Scoped Scan

1. Change Scan scope to "Part of page (CSS selector)". The selector text field becomes enabled.
2. Type `#section-a` into the selector field.
3. Activate "Run scan".

**Expected result:** only the violations located inside Section A appear (image, input, link, and contrast issues). Section B's issues (button, duplicate id) should not be listed. Repeat with `#section-b` to confirm the reverse: only Section B's issues appear.

### Test 6.3: Selector With No Matches

1. With "Part of page" still selected, type a selector that does not exist on the page, for example `#does-not-exist`.
2. Activate "Run scan".

**Expected result:** a plain-text error message is shown, such as "No elements match selector: #does-not-exist". No results list or crash should occur.

### Test 6.4: Highlighting and Focus Navigation

1. Run a whole-page scan (Test 6.1).
2. In the results list, activate one of the listed violation nodes (each is reachable by Tab and can be activated with Enter or Space).

**Expected result:** the page scrolls so the affected element is in view, and keyboard focus moves to that exact element — your screen reader should announce the element itself (for example, the unlabeled input or the empty button), not just a description of a highlight box. A colored outline also appears around the element on screen for sighted users, but the important, verifiable behavior is the focus move.

### Test 6.5: Clear Highlights

1. After running a scan and/or highlighting an element, activate the "Clear highlights" button.

**Expected result:** the results list in the popup is cleared. Running a new scan afterward should work normally.

## 7. Testing the DevTools Panel

The DevTools panel provides the same controls and results as the popup, but stays open alongside the page for repeated testing.

1. With the fixture page open, open DevTools (F12, or Ctrl+Shift+I / Cmd+Option+I).
2. Locate the "A11y Scanner" tab among the DevTools panels (you may need to activate the ">>" overflow menu if there are many tabs) and switch to it.
3. Repeat Tests 6.1 through 6.5 using the panel's controls instead of the popup's.

**Expected result:** behavior and results should match the popup exactly for the same scope and selector.

## 8. Expected Results Summary

The table below summarizes the violations built into the fixture page. Exact rule names and counts can vary slightly with axe-core updates; use this as a checklist of the categories of issues you should see reported, not as an exact byte-for-byte match.

| Section | Element | Likely axe rule | Typical impact | What it means |
|---|---|---|---|---|
| Section A | Image with no alt text | `image-alt` | Critical | Screen readers cannot describe the image to the user. |
| Section A | Text input with no label | `label` | Critical | Screen readers cannot announce what the field is for. |
| Section A | Link with no text | `link-name` | Serious | Screen readers announce a link with nothing to say. |
| Section A | Low-contrast paragraph | `color-contrast` | Serious | Text is difficult or impossible to read for low-vision users. |
| Section B | Button with no text | `button-name` | Critical | Screen readers announce a button with nothing to say. |
| Section B | Two buttons sharing one id | `duplicate-id` / `duplicate-id-active` | Minor/Serious | Duplicate ids can break labels, focus, and scripting that rely on unique ids. |
| Section B | `<div role="button">` with no keyboard support | reported as "incomplete" for manual review, or flagged by best-practice rules depending on axe-core version | N/A | A div styled as a button usually cannot be reached or activated with a keyboard. |

## 9. Troubleshooting

- **"Run scan" produces no visible response:** reload the fixture page and try again; the extension only injects its scanning code into a page once you run a scan against it.
- **Extension does not appear after "Load unpacked":** confirm you selected the top-level "taco" folder (the one that directly contains `manifest.json`), not a subfolder.
- **Results seem stale after editing code:** return to `chrome://extensions` and reload the extension, then reload the fixture page.
