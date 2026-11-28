import { spawnSync } from 'node:child_process';

const CONTROL_URL = 'http://127.0.0.1:8081';
export const CANARY_STAGES = [10, 20];
export const otherSlot = (slot) => slot === 'blue' ? 'green' : 'blue';

async function control(path, options = {}) {
  const response = await fetch(CONTROL_URL + path, {
    ...options,
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error(`router ${path} returned HTTP ${response.status}`);
  return response.json();
}

export async function getSlots() {
  const { slots } = await control('/state');
  const { blue, green } = slots;
  if (![blue, green].every(({ weight, requests, errors }) =>
    Number.isInteger(weight) && weight >= 0 &&
    Number.isSafeInteger(requests) && requests >= 0 &&
    Number.isSafeInteger(errors) && errors >= 0
  ) || blue.weight + green.weight !== 100) {
    throw new Error('router returned invalid slot weights or counters');
  }
  return slots;
}

export function describeWeights(slots) {
  return `blue=${slots.blue.weight} green=${slots.green.weight}`;
}

export async function setWeight(slot, weight) {
  const weights = { [slot]: weight, [otherSlot(slot)]: 100 - weight };
  await control('/weights', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(weights),
  });
  const slots = await getSlots();
  if (slots.blue.weight !== weights.blue || slots.green.weight !== weights.green) {
    throw new Error(`router did not confirm the requested weights: ${describeWeights(slots)}`);
  }
  return slots;
}

export function docker(args, options = {}) {
  const result = spawnSync('docker', args, { encoding: 'utf8', timeout: 60_000, ...options });
  if (result.error || result.status !== 0) {
    const detail = result.error?.message || result.stderr?.trim();
    throw new Error(`docker ${args.join(' ')} failed${detail ? ': ' + detail : ''}`);
  }
  return result.stdout?.trim();
}

export function slotStatus(slot) {
  return docker([
    'inspect', '--type', 'container', '--format',
    '{{if .State.Running}}{{if .State.Health}}{{.State.Health.Status}}{{else}}no-healthcheck{{end}}{{else}}stopped{{end}}',
    `linkbox-${slot}-1`,
  ]);
}
