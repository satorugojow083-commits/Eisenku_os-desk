#!/usr/bin/env bash
# Descarga llama.cpp en la versión exacta con la que se escribió el motor (commit fijado).
set -e
cd "$(dirname "$0")/.."
rm -rf llama.cpp && git clone https://github.com/ggml-org/llama.cpp llama.cpp
git -C llama.cpp checkout 2fff9e6bad31c9f8aaa1473424705a5ee62fd831
rm -rf llama.cpp/.git
echo "llama.cpp listo."
