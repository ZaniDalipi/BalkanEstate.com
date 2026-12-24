# classic/

The original `Modal`, `Toast` and `AlertDialog`, moved here from the legacy
`components/shared/` folder in Phase 3 (B9). Most of the app still uses them.

`../ui/` has newer variants with the same names that look different (glass toast,
a larger modal, a translated close label). Merging the two sets changes how
dialogs look, so it is left as an open item; new code uses `../ui/`.
