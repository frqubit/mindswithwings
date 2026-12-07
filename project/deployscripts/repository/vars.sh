#!/bin/bash

export DOMAIN=mindswithwings.com

export GIT_ROOT=$(git rev-parse --show-toplevel 2>/dev/null)
export DEPLOYSCRIPTS_ROOT=$GIT_ROOT/project/deployscripts
export DEPLOYSCRIPTS_REPO_ROOT=$DEPLOYSCRIPTS_ROOT/repository

echo_my_dir() {
    echo $( cd -- "$( dirname -- "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )
}
