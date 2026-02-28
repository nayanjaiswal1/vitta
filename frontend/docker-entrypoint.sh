#!/bin/sh

# Replace build-time placeholders in JavaScript files.
# This allows runtime configuration without rebuilding images.

if [ -n "$VITE_API_URL" ]; then
    find /usr/share/nginx/html -type f -name '*.js' -exec sed -i "s|VITE_API_URL_PLACEHOLDER|$VITE_API_URL|g" {} \;
fi

if [ -n "$VITE_ENABLE_WEBSOCKET" ]; then
    find /usr/share/nginx/html -type f -name '*.js' -exec sed -i "s|VITE_ENABLE_WEBSOCKET_PLACEHOLDER|$VITE_ENABLE_WEBSOCKET|g" {} \;
else
    find /usr/share/nginx/html -type f -name '*.js' -exec sed -i "s|VITE_ENABLE_WEBSOCKET_PLACEHOLDER|false|g" {} \;
fi

if [ -n "$VITE_WS_URL" ]; then
    find /usr/share/nginx/html -type f -name '*.js' -exec sed -i "s|VITE_WS_URL_PLACEHOLDER|$VITE_WS_URL|g" {} \;
fi

# Start nginx
exec "$@"
