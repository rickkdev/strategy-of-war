export const raceSessionKey = "strategy-race";

export function readTicket() {
  try {
    const ticket = JSON.parse(sessionStorage.getItem(raceSessionKey));
    if (typeof ticket?.code === "string" && typeof ticket.token === "string")
      return ticket;
  } catch {
    // A race can still run without reload recovery.
  }
  return null;
}

export function storeTicket(ticket) {
  try {
    if (ticket) sessionStorage.setItem(raceSessionKey, JSON.stringify(ticket));
    else sessionStorage.removeItem(raceSessionKey);
  } catch {
    // The active socket keeps its own copy for reconnects.
  }
}
