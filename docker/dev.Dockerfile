# Development image shared by the backend and frontend services.
# Source code is bind-mounted at /app; dependencies live in named volumes.
FROM node:22-alpine

WORKDIR /app

COPY docker/dev-entrypoint.sh /usr/local/bin/dev-entrypoint
RUN chmod +x /usr/local/bin/dev-entrypoint

ENTRYPOINT ["dev-entrypoint"]
CMD ["npm", "run", "dev", "-w", "backend"]
