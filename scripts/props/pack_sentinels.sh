#!/bin/sh
# After sentinels.py, with gltfpack 0.23 on PATH
set -eu
cd "$(dirname "$0")/../../public/assets/models"
for name in serpent golem dragon leviathan; do
  gltfpack -kn -cc -i "$name.glb" -o "$name.packed.glb"
  mv "$name.packed.glb" "$name.glb"
done
