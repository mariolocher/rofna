PY ?= python3
.PHONY: model html all shots test studio studio-shots
model:            ## PDF -> data/model.json (full pipeline)
	$(PY) pipeline/build.py
	$(PY) pipeline/open.py
	$(PY) pipeline/model.py
	$(PY) pipeline/assemble.py
	$(PY) pipeline/extras.py
	$(PY) pipeline/ug.py
	$(PY) pipeline/dg.py
	$(PY) pipeline/lift.py
html:             ## inline model + viewer -> dist/rofna-house.html
	$(PY) tools/build_html.py
all: model html
shots:            ## exterior + OG top view screenshots into data/previews/
	$(PY) tools/screenshot.py "exterior=1" "og_top=HOUSE.S.orbit.pitch=1.45;HOUSE.S.orbit.dist=30;HOUSE.setLevel('OG')"
test:             ## stair walk smoke test
	$(PY) tools/walk_test.py
studio:           ## material library + studio engine/scene -> dist/kitchen-studio.html
	$(PY) tools/build_studio.py
studio-shots:     ## screenshots of the kitchen studio into data/previews/
	$(PY) tools/studio_shot.py "island=" "wall=document.querySelectorAll('#views button')[1].click()" "dark=document.querySelectorAll('#presets button')[2].click()"
