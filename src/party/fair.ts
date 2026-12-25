// Team scores, the same way in every game: a side's score is exactly what its people earned, so anyone adding up the screen gets the same winner.
/**
 * What something worth n pays one person when everybody on a side can win it. The bigger side gets n; the smaller side gets more a head,
 * so that numbers are no advantage. step: what to round to, so scores stay easy to add up.
 */
export const perHead = (n: number, mine: number, theirs: number, step = 1) => (mine && theirs > mine ? Math.round((n * theirs) / mine / step) * step : n);
