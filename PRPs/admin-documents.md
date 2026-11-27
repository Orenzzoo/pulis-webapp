# Documents and Forms redesign

## References

- [Finder preview pane](https://support.apple.com/guide/mac-help/-mchl1e4644c2/mac)
- [Quick Look](https://support.apple.com/guide/mac-help/view-and-edit-files-with-quick-look-mh14119/mac)
- [Pages template chooser](https://support.apple.com/guide/pages/use-templates-tan5c52a733c/mac)

## Work

1. Give the alternative library a full-width list that shares space with an inspector when a document is selected. Keep search, status filters, department filters, and existing selection URLs.
2. Keep attachment and review actions in the inspector. Preview attached PDFs and supported images with the browser, and keep downloads available.
3. Present the four fictional templates in a chooser. Group the original fields by purpose, keep the existing validation and PDF generation, and let users return to edit, download, or save.
4. Keep the original presentation available through the shared shell.

## Verify

- Client lint and build passed.
- Verified search, filters, PNG upload and preview, validation, approval, release, and decline with a required reason.
- Opened all four templates and completed a fictional memorandum. Verified required-field focus, draft editing, PDF download, and saving to the library. The downloaded file parsed as a one-page PDF. The embedded test browser left PDF previews blank, so the preview includes download guidance.
- Reviewed Light and Dark at desktop and phone widths, checked System appearance, and verified the original comparison and Admin role guard.
