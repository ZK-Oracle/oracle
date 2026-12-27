// Deterministic dry run. No proof, database access, wallet or RPC.
export function scenario(policy, requests) {
  if (!Array.isArray(requests) || requests.length > 10000) throw Error('expected up to 10000 requests');
  let remaining = policy.daily;
  const seen = new Set();
  return requests.map((request, index) => {
    let reason = 'eligible';
    if (!request || Object.keys(request).sort().join(',') !== 'amount,network,nonce,to') reason = 'request fields';
    else if (request.network !== policy.network) reason = 'network';
    else if (request.to !== policy.to) reason = 'recipient';
    else if (!Number.isSafeInteger(request.amount) || request.amount < (policy.minimum??1) || request.amount > policy.limit) reason = 'amount';
    else if (typeof request.nonce !== 'string' || !/^[a-f0-9]{32}$/.test(request.nonce)) reason = 'nonce';
    else if (seen.has(request.nonce)) reason = 'replay';
    else if (policy.requests!=null && seen.size>=policy.requests) reason = 'request limit';
    else if (request.amount > remaining) reason = 'daily limit';
    else {
      remaining -= request.amount;
      seen.add(request.nonce);
    }
    return {index,reason,remaining};
  });
}
