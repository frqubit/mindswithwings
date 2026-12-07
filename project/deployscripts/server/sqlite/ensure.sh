#!/bin/bash

set -eu

if rpm -q sqlite; then
    exit 0
else
    exit 1
fi
