#!/bin/sh
# One file for a venue's Apps Script copy (the live projects keep everything in one Code.gs).
cd "$(dirname "$0")" && cat Code.gs Texting.gs Chat.gs Assistant.gs Guide.gs Booked.gs Reviews.gs Health.gs Crm.gs > "${1:-/tmp/Staygent-engine.gs}" && echo "${1:-/tmp/Staygent-engine.gs}"
