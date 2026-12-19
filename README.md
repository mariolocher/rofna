# Rofna house – 3D walkthrough

Open `dist/rofna-house.html` in a browser. Orbit or walk (joystick / WASD), switch floors with the lift buttons, toggle Plan vs Designed, ceilings, roof, evening light and material variants. Tap a room for its plan data.

Rebuild:
```
pip install -r requirements.txt
make all        # PDF -> data/model.json -> dist/rofna-house.html
make html       # after editing viewer/app.js, viewer/design.js or viewer/shell.html
```
See `CLAUDE.md` for structure, coordinate system, assumptions and next steps.
