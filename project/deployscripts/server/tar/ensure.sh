#!/bin/bash

set -eu

if rpm -q tar; then
    exit 0
else
    exit 1
fi
