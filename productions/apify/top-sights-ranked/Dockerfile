# Plain Node.js Actor: no browser, only the Apify SDK (pinned in package.json).
FROM apify/actor-node:22

COPY --chown=myuser:myuser package*.json ./
RUN npm --quiet set progress=false \
 && npm install --omit=dev --omit=optional --no-audit --no-fund \
 && node --version && npm --version

COPY --chown=myuser:myuser . ./

CMD ["node", "src/main.js"]
