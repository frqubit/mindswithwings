#!/bin/bash

set -eu

if rpm -q httpd; then
    exit 0
else
    exit 1
fi
