// The order of the scoreboard on Vandaag (euroChain.js); pure, so the tests can read it without a page.
/** The ones that came closer first, then the server's order (nearest to a paying customer first); paper money last. */
export function orderChains(chains) {
  return [...chains].sort((a, b) => Number(!!a.noEuro) - Number(!!b.noEuro) || Number(b.closer) - Number(a.closer));
}
