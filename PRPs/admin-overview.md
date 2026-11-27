# Admin Overview redesign

Use the approved shell for `/admin?layout=workspace`. Keep the original dashboard at `/admin` and share the existing data, shortcuts, and shift editor across both views.

## Work

1. Organize the new overview around personnel totals, upcoming requests, and priority issues. Keep the request and document links.
2. Show the day's batches on a midnight-to-midnight grid. Keep the time marker, overnight shifts, and the schedule detail control. Show an editable shift list at phone widths.
3. Keep profile fields within the dialog using columns that respond to the dialog width. Use **New request** to open the form and **Create request** to submit it.

## Verify

- [x] Run lint and build.
- [x] Review both appearances at desktop and phone widths in the Windows browser.
- [x] Check overnight segments, shift hours and personnel assignment, request creation, dashboard shortcuts, the comparison view, and account dialog sizing.
