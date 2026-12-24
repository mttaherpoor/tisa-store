#!/bin/sh
set -eu
mkdir -p /output/static/home /output/homepages
# Never delete prior assets: open pages and rollback may still reference them.
cp -R /release/. /output/static/home/
cp /release/homepages/*.html /output/homepages/
