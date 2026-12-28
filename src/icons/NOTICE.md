# Icon notice

The SVGs in `noto/` are unmodified files from **Noto Emoji** by Google:

- Source: https://github.com/googlefonts/noto-emoji, directory `2D/svg/`
  (`emoji_u<codepoints>.svg`), branch `main` at commit
  `3f09871afd5de7289104b2feb6192f5c196af32a`.
- Only the files referenced by `iconMap.ts` and the emoji used in seed data are
  shipped.

## Licence

The repository README states: "Tools and most image resources are under the
Apache license, version 2.0", but that link points to the repository root
`LICENSE`, which is the **SIL Open Font License 1.1**. That file is copied here
as `LICENSE-noto-emoji.txt`. Both licences permit bundling and redistribution
in this app; the OFL text is included to satisfy whichever one applies.

Emoji typed by users (category and reward icons) that have no shipped SVG fall
back to the system emoji font.
