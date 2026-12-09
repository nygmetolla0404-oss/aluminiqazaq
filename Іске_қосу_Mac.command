#!/bin/bash
# AlumLab 3D — компьютерде іске қосу (macOS). Екі рет басыңыз.
cd "$(dirname "$0")"
echo "AlumLab 3D: http://localhost:8765 — терезені жаппаңыз (тоқтату: Ctrl+C)"
(sleep 1; open "http://localhost:8765/index.html") &
python3 -m http.server 8765
