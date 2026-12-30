#!/bin/sh
# Menyalin sumber (tanpa pustaka dan hasil bangun) ke folder lain.
set -e; [ -n "$1" ] || { echo "Pemakaian: simpan.sh FOLDER"; exit 1; }
cd "$(dirname "$0")/.."; mkdir -p "$1"; tar --exclude=./node_modules --exclude=./dist --exclude=./dist-electron --exclude=./rilis --exclude=./resources/bin --exclude=./.git --exclude=./.uji -cf - . | tar -xf - -C "$1"
