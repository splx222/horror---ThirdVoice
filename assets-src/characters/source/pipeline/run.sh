#!/bin/bash
# run a script in an isolated, factory-default headless Blender
cd "$(dirname "$0")"; export PYTHONDONTWRITEBYTECODE=1
"/c/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe" -b --factory-startup -P "$1" -- "${@:2}" 2>&1 | grep -v -E "HIPEW|^$|render +\| Saved|Blender quit|Blender 5|Read prefs"
