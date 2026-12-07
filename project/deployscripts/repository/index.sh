#!/bin/bash

set -eu

export INDEX_DIR=$( cd -- "$( dirname -- "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )

source $INDEX_DIR/vars.sh
