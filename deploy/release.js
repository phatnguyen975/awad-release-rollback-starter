import { setTimeout as wait } from 'node:timers/promises';
import {
  CANARY_STAGES, describeWeights, docker, getSlots, otherSlot, setWeight, slotStatus,
} from './control.js';

const HOLD_MS = 15_000;
const POLL_MS = 500;
const HEALTH_TIMEOUT_MS = 45_000;
const ERROR_LIMIT = 1;

async function waitForHealthy(slot) {
  const deadline = performance.now() + HEALTH_TIMEOUT_MS;
  while (performance.now() < deadline) {
    const status = slotStatus(slot);
    if (status === 'healthy') return;
    if (status !== 'starting') throw new Error(`${slot} is ${status}; expected Docker health`);
    await wait(POLL_MS);
  }
  throw new Error(`timed out waiting for ${slot} to become healthy`);
}

async function observe(candidate, weight, baseline) {
  const deadline = performance.now() + HOLD_MS;
  let slots;
  let requests = 0;
  do {
    await wait(POLL_MS);
    slots = await getSlots();
    const current = slots[candidate];
    if (current.weight !== weight) {
      throw new Error(`weights changed during observation: ${describeWeights(slots)}`);
    }
    requests = current.requests - baseline.requests;
    const errors = current.errors - baseline.errors;
    if (requests < 0 || errors < 0) throw new Error('router counters reset during observation');
    if (errors >= ERROR_LIMIT) {
      const ratio = requests > 0 ? `${(100 * errors / requests).toFixed(1)}%` : 'unavailable';
      throw new Error(`${candidate} at ${weight}%: ${requests} requests, ${errors} errors, ratio ${ratio}, limit ${ERROR_LIMIT} error`);
    }
  } while (performance.now() < deadline);
  if (requests === 0) throw new Error(`${candidate} at ${weight}% received no requests during observation`);
  console.log(`Canary passed at ${weight}%: ${requests} requests, 0 errors`);
  return slots;
}

async function release(tag) {
  const starting = await getSlots();
  const stable = starting.blue.weight === 100 ? 'blue' : starting.green.weight === 100 ? 'green' : null;
  if (!stable) throw new Error('release requires an idle slot; current traffic is split');
  const candidate = otherSlot(stable);
  docker(['image', 'inspect', `linkbox:${tag}`]);
  console.log(`Deploying linkbox:${tag} to idle ${candidate}; ${stable} remains at 100%`);
  docker(['compose', 'up', '-d', '--no-deps', candidate], {
    env: { ...process.env, [`${candidate.toUpperCase()}_TAG`]: tag },
    stdio: 'inherit',
  });
  await waitForHealthy(candidate);
  console.log(`${candidate} is healthy according to Docker`);

  let slots = await getSlots();
  if (slots[stable].weight !== 100) throw new Error('weights changed while preparing the idle slot');
  try {
    for (const weight of CANARY_STAGES) {
      const assigned = await setWeight(candidate, weight);
      console.log(`Canary stage ${weight}% for at least ${HOLD_MS / 1000} s: ${describeWeights(assigned)} (confirmed by GET /state)`);
      slots = await observe(candidate, weight, slots[candidate]);
    }
    const promoted = await setWeight(candidate, 100);
    console.log(`Released linkbox:${tag}: ${describeWeights(promoted)} (confirmed by GET /state)`);
  } catch (error) {
    console.error(`Canary gate stopped linkbox:${tag}: ${error.message}`);
    try {
      const restored = await setWeight(stable, 100);
      console.error(`Canary gate restored ${stable}: ${describeWeights(restored)} (confirmed by GET /state)`);
    } catch (restoreError) {
      throw new Error(`automatic rollback could not be confirmed: ${restoreError.message}`);
    }
    process.exitCode = 1;
  }
}

const [tag, ...extra] = process.argv.slice(2);
if (!tag || extra.length || !/^[\w][\w.-]{0,127}$/.test(tag)) {
  console.error('usage: npm run release -- <image-tag>');
  process.exitCode = 2;
} else {
  try {
    await release(tag);
  } catch (error) {
    console.error(`Release failed: ${error.message}`);
    process.exitCode = 1;
  }
}
