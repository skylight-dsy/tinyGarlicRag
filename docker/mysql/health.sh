#!/bin/bash

set -e

if mysqladmin ping \
    -uroot \
    -p"$MYSQL_ROOT_PASSWORD" \
    --silent >/dev/null 2>&1; then
    echo "MySQL is healthy - successfully pinged via local socket"
    exit 0
else
    echo "ERROR: MySQL health check failed" >&2
    exit 1
fi
