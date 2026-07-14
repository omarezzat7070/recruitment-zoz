// Escapes RegExp special characters in a user-provided string so it can be
// safely used inside a MongoDB $regex query (e.g. names with "+", "(", ".", etc).
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = escapeRegex;
