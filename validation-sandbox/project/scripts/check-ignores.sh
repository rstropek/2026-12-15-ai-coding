#!/bin/sh
if grep -rnE --include='*.ts' --exclude-dir=node_modules \
  'biome-ignore|@ts-ignore|@ts-expect-error|@ts-nocheck' packages scripts
then
  echo "Ignore comments are not allowed. Fix the problem in the code." >&2
  exit 1
fi
